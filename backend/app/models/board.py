from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime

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