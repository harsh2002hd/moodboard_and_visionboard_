from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routes import boards

app = FastAPI(
    title="Moodboard and Vision Board API",
    description="API for managing moodboards and vision boards",
    version="1.0.0"
)

# Add CORS middleware to allow frontend to communicate with backend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, specify exact origins
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(boards.router)

@app.get("/")
async def root():
    """Root endpoint"""
    return {"message": "Welcome to the Moodboard and Vision Board API"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)