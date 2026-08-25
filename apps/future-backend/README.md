# Ówà Future Backend (FastAPI Service)

> **Status:** Dormant / Not currently deployed or connected to the app.

## Purpose
This repository holds the Python FastAPI backend service. 

Currently, all live production functionality (ride requesting, passenger booking, driver radar, real-time bidding, and user profile management) runs 100% directly through the **Supabase JavaScript SDK & Realtime Engine** from `apps/web`.

This backend codebase is reserved for future enterprise features such as:
1. **Payments & Escrow Integration:** Handling payment webhooks (Paystack/Flutterwave) and escrow payouts.
2. **Driver NIN/BVN Identity Verification:** Performing official identity checks against government/KYC APIs.

These features require server-side secret keys that cannot live in the frontend web client.
