import { Injectable, NotFoundException, InternalServerErrorException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { TransactionType, TransactionStatus } from '@prisma/client';

@Injectable()
export class WalletsService {
  constructor(private prisma: PrismaService) {}

  async getWallet(supabaseId: string) {
    const user = await this.prisma.user.findUnique({ where: { supabaseId } });
    if (!user) throw new NotFoundException('User not found');

    let wallet = await this.prisma.wallet.findUnique({
      where: { userId: user.id },
      include: {
        transactions: {
          orderBy: { createdAt: 'desc' },
          take: 10
        }
      }
    });

    if (!wallet) {
      wallet = await this.prisma.wallet.create({
        data: {
          userId: user.id,
          balance: 0,
          escrowBalance: 0
        },
        include: { transactions: true }
      });
    }

    return wallet;
  }

  async fundWallet(supabaseId: string, amount: number, reference: string) {
    const user = await this.prisma.user.findUnique({ where: { supabaseId } });
    if (!user) throw new NotFoundException('User not found');

    const wallet = await this.prisma.wallet.findUnique({ where: { userId: user.id } });
    if (!wallet) throw new NotFoundException('Wallet not found');

    // Make sure we haven't already processed this reference
    const existingTx = await this.prisma.transaction.findUnique({ where: { reference } });
    if (existingTx) return wallet; // Idempotent

    try {
      const updatedWallet = await this.prisma.$transaction(async (tx) => {
        // 1. Add transaction record
        await tx.transaction.create({
          data: {
            walletId: wallet.id,
            amount: amount,
            type: TransactionType.DEPOSIT,
            status: TransactionStatus.SUCCESS,
            reference: reference,
            description: 'Card Funding'
          }
        });

        // 2. Update wallet balance
        return tx.wallet.update({
          where: { id: wallet.id },
          data: { balance: { increment: amount } },
          include: {
            transactions: {
              orderBy: { createdAt: 'desc' },
              take: 10
            }
          }
        });
      });

      return updatedWallet;
    } catch (error) {
      console.error('Funding failed:', error);
      throw new InternalServerErrorException('Funding failed');
    }
  }
}
