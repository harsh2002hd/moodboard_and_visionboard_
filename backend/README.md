# Moodboard and Vision Board API

This is the backend API for the Moodboard and Vision Board application, built with FastAPI.

## Features

- Create, read, update, and delete moodboards and vision boards
- Manage items within boards (text, images, etc.)
- Store data in JSON format (in production, this would be replaced with a proper database)

## API Endpoints

### Boards

- `GET /boards` - Get all boards
- `GET /boards/{board_id}` - Get a specific board
- `POST /boards` - Create a new board
- `PUT /boards/{board_id}` - Update a board
- `DELETE /boards/{board_id}` - Delete a board

### Items

- `POST /boards/{board_id}/items` - Add an item to a board
- `DELETE /boards/{board_id}/items/{item_id}` - Delete an item from a board

## Setup

1. Install dependencies:
   ```
   pip install -r requirements.txt
   ```

2. Run the server:
   ```
   python main.py
   ```

3. Access the API documentation at `http://localhost:8000/docs`

## Project Structure

```
backend/
├── app/
│   ├── __init__.py
│   ├── main.py              # Main FastAPI application
│   ├── models/              # Pydantic models
│   │   ├── __init__.py
│   │   └── board.py
│   ├── routes/              # API routes
│   │   ├── __init__.py
│   │   └── boards.py
│   └── utils/               # Utility functions
│       ├── __init__.py
│       └── data_manager.py
├── data/                    # Data storage (JSON files)
├── main.py                  # Entry point
└── requirements.txt         # Dependencies
```