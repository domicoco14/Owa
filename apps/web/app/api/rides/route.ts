import { NextResponse } from 'next/server';

// Global in-memory storage for active rides across all devices, accounts, and browsers
let GLOBAL_RIDE_REQUESTS: any[] = [
  {
    id: 'ride_demo_101',
    type: 'INSTANT',
    passengerName: 'Akinsola (Passenger)',
    pickupAddress: 'Ikeja City Mall, Ikeja, Lagos',
    dropoffAddress: 'Eko Hotels & Suites, Victoria Island, Lagos',
    pickupLat: 6.6018,
    pickupLng: 3.3515,
    dropoffLat: 6.4281,
    dropoffLng: 3.4219,
    estimatedFare: 4500,
    offeredFare: 4500,
    distanceKm: 16.8,
    durationMins: 32,
    status: 'SEARCHING',
    counterBids: [],
    createdAt: new Date().toISOString(),
  }
];

export async function GET() {
  return NextResponse.json({
    success: true,
    requests: GLOBAL_RIDE_REQUESTS.filter((r) => r.status === 'SEARCHING' || r.status === 'COUNTER_BID_SENT'),
    allRides: GLOBAL_RIDE_REQUESTS,
  });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    if (!body || !body.id) {
      return NextResponse.json({ success: false, error: 'Invalid payload' }, { status: 400 });
    }

    const newRequest = {
      ...body,
      status: 'SEARCHING',
      counterBids: body.counterBids || [],
      createdAt: body.createdAt || new Date().toISOString(),
    };

    // Filter out existing request with same ID and prepend new request
    GLOBAL_RIDE_REQUESTS = [newRequest, ...GLOBAL_RIDE_REQUESTS.filter((r) => r.id !== newRequest.id)];

    return NextResponse.json({
      success: true,
      message: 'Ride request posted globally',
      request: newRequest,
      totalActive: GLOBAL_RIDE_REQUESTS.length,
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

    const index = GLOBAL_RIDE_REQUESTS.findIndex((r) => r.id === rideId);

    if (action === 'COUNTER_BID') {
      if (index !== -1) {
        const existingBids = GLOBAL_RIDE_REQUESTS[index].counterBids || [];
        GLOBAL_RIDE_REQUESTS[index] = {
          ...GLOBAL_RIDE_REQUESTS[index],
          status: 'COUNTER_BID_SENT',
          counterBids: [
            ...existingBids,
            {
              id: 'bid_' + Date.now(),
              driverName: driverName || 'Verified Ówà Driver',
              counterPrice: counterPrice || 5000,
              createdAt: new Date().toISOString(),
            }
          ]
        };
      }
      return NextResponse.json({ success: true, request: GLOBAL_RIDE_REQUESTS[index] });
    }

    if (action === 'ACCEPT_BID' || action === 'DRIVER_ACCEPT') {
      if (index !== -1) {
        GLOBAL_RIDE_REQUESTS[index] = {
          ...GLOBAL_RIDE_REQUESTS[index],
          status: 'ACCEPTED',
          offeredFare: agreedFare || counterPrice || GLOBAL_RIDE_REQUESTS[index].offeredFare,
          driverName: driverName || 'Verified Ówà Driver',
        };
      }
      return NextResponse.json({ success: true, request: GLOBAL_RIDE_REQUESTS[index] });
    }

    return NextResponse.json({ success: false, error: 'Unknown action' }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
