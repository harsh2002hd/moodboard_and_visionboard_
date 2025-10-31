from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from typing import List, Optional
import json
import os
from datetime import datetime

app = FastAPI(title="Moodboard and Vision Board API", version="1.0.0")

# Data models
class Position(BaseModel):
    x: float
    y: float

class Item(BaseModel):
    id: str
    content: str
    details: Optional[List[str]] = []
    aiGenerated: Optional[bool] = False
    position: Position
    type: str  # 'text' or 'image'
    title: Optional[str] = None

class Board(BaseModel):
    id: str
    name: str
    mode: str  # 'moodboard' or 'visionboard'
    items: List[Item] = []
    createdAt: str
    updatedAt: str

class CreateBoardRequest(BaseModel):
    name: str
    mode: str

class UpdateBoardRequest(BaseModel):
    name: Optional[str] = None
    mode: Optional[str] = None
    items: Optional[List[Item]] = None

# Data storage (in production, this would be a database)
DATA_FILE = "data/boards.json"
os.makedirs("data", exist_ok=True)

def load_boards():
    """Load boards from JSON file"""
    if os.path.exists(DATA_FILE):
        with open(DATA_FILE, 'r') as f:
            return json.load(f)
    return []

def save_boards(boards):
    """Save boards to JSON file"""
    with open(DATA_FILE, 'w') as f:
        json.dump(boards, f, indent=2)

# API Routes
@app.get("/")
async def root():
    """Root endpoint"""
    return {"message": "Welcome to the Moodboard and Vision Board API"}

@app.get("/boards")
async def get_boards():
    """Get all boards"""
    boards = load_boards()
    return {"boards": boards, "count": len(boards)}

@app.get("/boards/{board_id}")
async def get_board(board_id: str):
    """Get a specific board by ID"""
    boards = load_boards()
    for board in boards:
        if board["id"] == board_id:
            return {"board": board}
    raise HTTPException(status_code=404, detail="Board not found")

@app.post("/boards")
async def create_board(request: CreateBoardRequest):
    """Create a new board"""
    boards = load_boards()
    
    # Create new board
    new_board = {
        "id": str(len(boards) + 1),
        "name": request.name,
        "mode": request.mode,
        "items": [],
        "createdAt": datetime.now().isoformat(),
        "updatedAt": datetime.now().isoformat()
    }
    
    boards.append(new_board)
    save_boards(boards)
    
    return {"board": new_board, "message": "Board created successfully"}

@app.put("/boards/{board_id}")
async def update_board(board_id: str, request: UpdateBoardRequest):
    """Update a board"""
    boards = load_boards()
    
    for i, board in enumerate(boards):
        if board["id"] == board_id:
            # Update board fields if provided
            if request.name is not None:
                boards[i]["name"] = request.name
            if request.mode is not None:
                boards[i]["mode"] = request.mode
            if request.items is not None:
                boards[i]["items"] = [item.dict() for item in request.items]
            
            boards[i]["updatedAt"] = datetime.now().isoformat()
            save_boards(boards)
            return {"board": boards[i], "message": "Board updated successfully"}
    
    raise HTTPException(status_code=404, detail="Board not found")

@app.delete("/boards/{board_id}")
async def delete_board(board_id: str):
    """Delete a board"""
    boards = load_boards()
    
    for i, board in enumerate(boards):
        if board["id"] == board_id:
            deleted_board = boards.pop(i)
            save_boards(boards)
            return {"board": deleted_board, "message": "Board deleted successfully"}
    
    raise HTTPException(status_code=404, detail="Board not found")

@app.post("/boards/{board_id}/items")
async def add_item(board_id: str, item: Item):
    """Add an item to a board"""
    boards = load_boards()
    
    for i, board in enumerate(boards):
        if board["id"] == board_id:
            item_dict = item.dict()
            boards[i]["items"].append(item_dict)
            boards[i]["updatedAt"] = datetime.now().isoformat()
            save_boards(boards)
            return {"item": item_dict, "message": "Item added successfully"}
    
    raise HTTPException(status_code=404, detail="Board not found")

@app.delete("/boards/{board_id}/items/{item_id}")
async def delete_item(board_id: str, item_id: str):
    """Delete an item from a board"""
    boards = load_boards()
    
    for i, board in enumerate(boards):
        if board["id"] == board_id:
            for j, item in enumerate(board["items"]):
                if item["id"] == item_id:
                    deleted_item = boards[i]["items"].pop(j)
                    boards[i]["updatedAt"] = datetime.now().isoformat()
                    save_boards(boards)
                    return {"item": deleted_item, "message": "Item deleted successfully"}
            raise HTTPException(status_code=404, detail="Item not found")
    
    raise HTTPException(status_code=404, detail="Board not found")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)