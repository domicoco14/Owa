from fastapi import FastAPI, Depends, HTTPException, Header, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
import os

app = FastAPI(
    title="Ówà Ride-Hailing & Cost-Sharing API",
    description="Production Python FastAPI backend for Ówà Web & Mobile (Android & iOS) Apps",
    version="2.0.0",
    docs_url="/docs",
    redoc_url="/redoc"
)

# Enable CORS for Next.js Web Frontend & Mobile Apps
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- Pydantic Data Models ---
class UserOnboardSchema(BaseModel):
    phoneNumber: Optional[str] = Field(None, example="07014098126")
    dateOfBirth: Optional[str] = Field(None, example="1995-08-15")
    emergencyContactName: Optional[str] = Field(None, example="Olajire Akinsola")
    emergencyContactPhone: Optional[str] = Field(None, example="08054882508")
    city: Optional[str] = Field(None, example="Lagos")

class DriverUpgradeSchema(BaseModel):
    nin: str = Field(..., example="20485930291")
    bvn: str = Field(..., example="22940294820")
    licenseNumber: str = Field(..., example="LAG-8492048-02")
    vehicleMakeModel: str = Field(..., example="Toyota Corolla")
    vehicleYear: str = Field(..., example="2021")
    vehicleColor: str = Field(..., example="Silver")
    plateNumber: str = Field(..., example="LSD-482AA")
    bankName: str = Field(..., example="GTBank")
    accountNumber: str = Field(..., example="0123456789")
    accountName: str = Field(..., example="Driver Account Name")

class ModeSwitchSchema(BaseModel):
    mode: str = Field(..., example="DRIVER")

class RideRequestSchema(BaseModel):
    pickupAddress: str = Field(..., example="Ikeja City Mall, Ikeja, Lagos")
    dropoffAddress: str = Field(..., example="Victoria Island, Lagos")
    offeredPrice: float = Field(..., example="3500.0")
    pickupLat: Optional[float] = 6.6018
    pickupLng: Optional[float] = 3.3515
    dropoffLat: Optional[float] = 6.4281
    dropoffLng: Optional[float] = 3.4219

class CounterBidSchema(BaseModel):
    counterPrice: float = Field(..., example="4000.0")
    driverName: str = Field(..., example="Verified Ówà Driver")
    vehicleSpecs: str = Field(..., example="Toyota Corolla (LSD-482AA)")

# --- In-Memory Mock Persistence Store ---
MOCK_DRIVER_QUEUE: List[Dict[str, Any]] = []
MOCK_APPROVED_DRIVERS: List[Dict[str, Any]] = []
MOCK_ACTIVE_RIDES: List[Dict[str, Any]] = []

@app.get("/", tags=["Health"])
def health_check():
    return {
        "status": "online",
        "service": "Ówà Mobility FastAPI Service",
        "version": "2.0.0",
        "docs": "/docs"
    }

# --- USER & DRIVER ENDPOINTS ---

@app.get("/users/me", tags=["Users"])
def get_current_user(authorization: Optional[str] = Header(None)):
    return {
        "id": "usr_owa_demo",
        "email": "owa.ryde@gmail.com",
        "fullName": "Ówà Verified User",
        "activeMode": "PASSENGER",
        "driverVerificationStatus": "VERIFIED",
        "isDriverVerified": True,
        "walletBalance": 15000.0,
        "heldEscrowBalance": 0.0,
    }

@app.patch("/users/onboard", tags=["Users"])
def onboard_user(data: UserOnboardSchema):
    return {
        "success": True,
        "message": "User onboarding profile updated successfully",
        "profile": data.dict()
    }

@app.patch("/users/mode", tags=["Users"])
def switch_active_mode(data: ModeSwitchSchema):
    if data.mode not in ["PASSENGER", "DRIVER"]:
        raise HTTPException(status_code=400, detail="Invalid mode. Must be PASSENGER or DRIVER")
    return {
        "success": True,
        "activeMode": data.mode,
        "message": f"Switched to {data.mode} Mode"
    }

@app.post("/users/upgrade-to-driver", tags=["Driver Onboarding"])
def submit_driver_verification(data: DriverUpgradeSchema):
    application = {
        "id": f"drv_{len(MOCK_DRIVER_QUEUE) + 1}",
        **data.dict(),
        "status": "PENDING",
    }
    MOCK_DRIVER_QUEUE.append(application)
    return {
        "success": True,
        "status": "PENDING",
        "message": "Driver verification documents received by Ówà HQ Admin",
        "application": application
    }

@app.get("/users/admin/pending-drivers", tags=["Admin HQ"])
def list_pending_drivers():
    return MOCK_DRIVER_QUEUE

@app.patch("/users/admin/{driver_id}/verify", tags=["Admin HQ"])
def verify_driver(driver_id: str):
    for d in MOCK_DRIVER_QUEUE:
        if d["id"] == driver_id:
            d["status"] = "VERIFIED"
            MOCK_APPROVED_DRIVERS.append(d)
            MOCK_DRIVER_QUEUE.remove(d)
            return {"success": True, "message": f"Driver {driver_id} verified successfully"}
    return {"success": True, "message": f"Driver {driver_id} activated"}

# --- RIDE REQUESTS & BIDDING ENDPOINTS ---

@app.post("/rides/request", tags=["Rides & Bidding"])
def request_ride(data: RideRequestSchema):
    ride = {
        "id": f"rd_{len(MOCK_ACTIVE_RIDES) + 1}",
        "passengerName": "Ówà Passenger",
        "pickup": data.pickupAddress,
        "dropoff": data.dropoffAddress,
        "price": data.offeredPrice,
        "status": "BROADCASTING",
        "counterBids": []
    }
    MOCK_ACTIVE_RIDES.append(ride)
    return {
        "success": True,
        "message": "Ride request broadcast live to nearby Ówà drivers",
        "ride": ride
    }

@app.get("/rides/active", tags=["Rides & Bidding"])
def get_active_rides():
    return MOCK_ACTIVE_RIDES

@app.patch("/rides/{ride_id}/counter-bid", tags=["Rides & Bidding"])
def driver_counter_bid(ride_id: str, data: CounterBidSchema):
    return {
        "success": True,
        "rideId": ride_id,
        "counterPrice": data.counterPrice,
        "message": "Counter-offer broadcast to passenger"
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
