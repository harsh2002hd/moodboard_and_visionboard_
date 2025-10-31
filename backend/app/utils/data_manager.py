import json
import os
from typing import List, Any

DATA_DIR = "data"
os.makedirs(DATA_DIR, exist_ok=True)

def load_data(file_name: str) -> List[Any]:
    """Load data from JSON file"""
    file_path = os.path.join(DATA_DIR, file_name)
    if os.path.exists(file_path):
        with open(file_path, 'r') as f:
            return json.load(f)
    return []

def save_data(file_name: str, data: List[Any]) -> None:
    """Save data to JSON file"""
    file_path = os.path.join(DATA_DIR, file_name)
    with open(file_path, 'w') as f:
        json.dump(data, f, indent=2)