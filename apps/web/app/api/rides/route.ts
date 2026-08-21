import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import os from 'os';

const DB_FILE = path.join(os.tmpdir(), 'owa_global_rides.json');

const INITIAL_REQUESTS: any[] = [
  {
    id: 'ride_unilag_default',
    type: 'INSTANT',
    passengerName: 'Akinsola Greatness',
    pickupAddress: 'UNILAG (University of Lagos), Akoka, Yaba, Lagos',
    dropoffAddress: 'YABATECH (Yaba College of Technology), Yaba, Lagos',
    pickupLat: 6.5158,
    pickupLng: 3.3898,
    dropoffLat: 6.5186,
    dropoffLng: 3.3725,
    estimatedFare: 2500,
    offeredFare: 2500,
    distanceKm: 3.5,
    durationMins: 12,
    status: 'SEARCHING',
    counterBids: [],
    createdAt: new Date().toISOString(),
  }
];

function readDb(): any[] {
  try {
    if (fs.existsSync(DB_FILE)) {
      const data = fs.readFileSync(DB_FILE, 'utf8');
      const parsed = JSON.parse(data);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch (e) {
    console.warn('DB read error:', e);
  }
  return INITIAL_REQUESTS;
}

function writeDb(rides: any[]) {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(rides, null, 2));
  } catch (e) {
    console.warn('DB write error:', e);
  }
}

export async function GET() {
  const rides = readDb();
  return NextResponse.json({
    success: true,
    requests: rides.filter((r) => r.status === 'SEARCHING' || r.status === 'COUNTER_BID_SENT'),
    allRides: rides,
  });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    if (!body || !body.id) {
      return NextResponse.json({ success: false, error: 'Invalid payload' }, { status: 400 });
    }

    const currentRides = readDb();
    const newRequest = {
      ...body,
      status: 'SEARCHING',
      counterBids: body.counterBids || [],
      createdAt: body.createdAt || new Date().toISOString(),
    };

    const updated = [newRequest, ...currentRides.filter((r) => r.id !== newRequest.id)];
    writeDb(updated);

    return NextResponse.json({
      success: true,
      message: 'Ride request posted globally',
      request: newRequest,
      totalActive: updated.length,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  try {
    const body = await req.json();
    const { action, rideId, counterPrice, driverName, agreedFare } = body;

    if (!rideId) {
      return NextResponse.json({ success: false, error: 'Missing rideId' }, { status: 400 });
    }

    const currentRides = readDb();
    const index = currentRides.findIndex((r) => r.id === rideId);

    if (action === 'COUNTER_BID') {
      if (index !== -1) {
        const existingBids = currentRides[index].counterBids || [];
        currentRides[index] = {
          ...currentRides[index],
          status: 'COUNTER_BID_SENT',
          counterBids: [
            ...existingBids,
            {
              id: 'bid_' + Date.now(),
              driverName: driverName || 'Verified Ówà Driver',
              counterPrice: counterPrice || 3000,
              createdAt: new Date().toISOString(),
            }
          ]
        };
        writeDb(currentRides);
      }
      return NextResponse.json({ success: true, request: currentRides[index] });
    }

    if (action === 'ACCEPT_BID' || action === 'DRIVER_ACCEPT') {
      if (index !== -1) {
        currentRides[index] = {
          ...currentRides[index],
          status: 'ACCEPTED',
          offeredFare: agreedFare || counterPrice || currentRides[index].offeredFare,
          driverName: driverName || 'Verified Ówà Driver',
        };
        writeDb(currentRides);
      }
      return NextResponse.json({ success: true, request: currentRides[index] });
    }

    return NextResponse.json({ success: false, error: 'Unknown action' }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
