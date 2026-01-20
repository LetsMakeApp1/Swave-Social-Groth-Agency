# WebSocket Routes for Real-time Updates
from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Depends, Query
from typing import Dict, Set, Optional
import json
import asyncio
from datetime import datetime, timezone
import jwt
import os

# Shared imports
import sys
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from shared.database import db

router = APIRouter(tags=["WebSocket"])

JWT_SECRET = os.environ.get('JWT_SECRET', 'fallback-secret')
JWT_ALGORITHM = os.environ.get('JWT_ALGORITHM', 'HS256')

# Connection manager for WebSocket connections
class ConnectionManager:
    def __init__(self):
        # Store connections by user_id
        self.active_connections: Dict[str, Set[WebSocket]] = {}
        # Store admin connections separately for broadcasts
        self.admin_connections: Set[WebSocket] = set()
        
    async def connect(self, websocket: WebSocket, user_id: str, is_admin: bool = False):
        await websocket.accept()
        if user_id not in self.active_connections:
            self.active_connections[user_id] = set()
        self.active_connections[user_id].add(websocket)
        if is_admin:
            self.admin_connections.add(websocket)
        
    def disconnect(self, websocket: WebSocket, user_id: str):
        if user_id in self.active_connections:
            self.active_connections[user_id].discard(websocket)
            if not self.active_connections[user_id]:
                del self.active_connections[user_id]
        self.admin_connections.discard(websocket)
        
    async def send_personal(self, user_id: str, message: dict):
        """Send message to a specific user"""
        if user_id in self.active_connections:
            disconnected = []
            for connection in self.active_connections[user_id]:
                try:
                    await connection.send_json(message)
                except Exception:
                    disconnected.append(connection)
            # Clean up disconnected
            for conn in disconnected:
                self.active_connections[user_id].discard(conn)
                
    async def broadcast_to_admins(self, message: dict):
        """Broadcast message to all connected admins"""
        disconnected = []
        for connection in self.admin_connections:
            try:
                await connection.send_json(message)
            except Exception:
                disconnected.append(connection)
        # Clean up disconnected
        for conn in disconnected:
            self.admin_connections.discard(conn)
            
    async def broadcast_all(self, message: dict):
        """Broadcast to all connected users"""
        for user_id in list(self.active_connections.keys()):
            await self.send_personal(user_id, message)

# Global connection manager
manager = ConnectionManager()

def verify_ws_token(token: str) -> Optional[dict]:
    """Verify JWT token for WebSocket authentication"""
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        return payload
    except Exception:
        return None

@router.websocket("/ws")
async def websocket_endpoint(
    websocket: WebSocket,
    token: str = Query(...)
):
    """
    WebSocket endpoint for real-time updates.
    Connect with: ws://host/api/ws?token=<jwt_token>
    
    Message types sent to clients:
    - new_message: New message received
    - approval_request: New content needs approval
    - approval_update: Content approval status changed
    - payment_received: New payment received
    - client_activity: Client performed an action
    - notification: General notification
    """
    # Verify token
    payload = verify_ws_token(token)
    if not payload:
        await websocket.close(code=4001, reason="Invalid token")
        return
    
    user_id = payload.get("user_id")
    user_role = payload.get("role", "client")
    is_admin = user_role == "admin"
    
    await manager.connect(websocket, user_id, is_admin)
    
    try:
        # Send connection confirmation
        await websocket.send_json({
            "type": "connected",
            "message": "WebSocket connected successfully",
            "user_id": user_id,
            "is_admin": is_admin,
            "timestamp": datetime.now(timezone.utc).isoformat()
        })
        
        # Keep connection alive and listen for client messages
        while True:
            try:
                # Wait for messages from client (ping/pong or other commands)
                data = await asyncio.wait_for(websocket.receive_json(), timeout=60)
                
                # Handle ping
                if data.get("type") == "ping":
                    await websocket.send_json({"type": "pong"})
                    
            except asyncio.TimeoutError:
                # Send keepalive ping
                try:
                    await websocket.send_json({"type": "ping"})
                except Exception:
                    break
                    
    except WebSocketDisconnect:
        pass
    finally:
        manager.disconnect(websocket, user_id)

# Helper functions to broadcast events from other parts of the app
async def notify_new_message(user_id: str, message_data: dict):
    """Notify user of new message"""
    await manager.send_personal(user_id, {
        "type": "new_message",
        "data": message_data,
        "timestamp": datetime.now(timezone.utc).isoformat()
    })

async def notify_admins_new_message(message_data: dict):
    """Notify all admins of new message"""
    await manager.broadcast_to_admins({
        "type": "new_message",
        "data": message_data,
        "timestamp": datetime.now(timezone.utc).isoformat()
    })

async def notify_approval_request(admin_message: dict, client_id: str = None):
    """Notify admins of new approval request"""
    await manager.broadcast_to_admins({
        "type": "approval_request",
        "data": admin_message,
        "client_id": client_id,
        "timestamp": datetime.now(timezone.utc).isoformat()
    })

async def notify_approval_update(client_id: str, update_data: dict):
    """Notify client of approval status change"""
    await manager.send_personal(client_id, {
        "type": "approval_update",
        "data": update_data,
        "timestamp": datetime.now(timezone.utc).isoformat()
    })

async def notify_payment_received(admin_notification: dict):
    """Notify admins of new payment"""
    await manager.broadcast_to_admins({
        "type": "payment_received",
        "data": admin_notification,
        "timestamp": datetime.now(timezone.utc).isoformat()
    })

async def notify_client_activity(activity_data: dict):
    """Notify admins of client activity"""
    await manager.broadcast_to_admins({
        "type": "client_activity",
        "data": activity_data,
        "timestamp": datetime.now(timezone.utc).isoformat()
    })

async def send_notification(user_id: str, notification: dict):
    """Send a general notification to a specific user"""
    await manager.send_personal(user_id, {
        "type": "notification",
        "data": notification,
        "timestamp": datetime.now(timezone.utc).isoformat()
    })

async def notify_new_content(client_id: str, content_data: dict):
    """Notify client that new content is ready for review"""
    await manager.send_personal(client_id, {
        "type": "new_content",
        "data": {
            "title": content_data.get("title", "New content ready"),
            "platform": content_data.get("platform"),
            "message": f"New {content_data.get('platform', 'social')} content is ready for your approval"
        },
        "timestamp": datetime.now(timezone.utc).isoformat()
    })

async def notify_invoice_created(client_id: str, invoice_data: dict):
    """Notify client that a new invoice is available"""
    await manager.send_personal(client_id, {
        "type": "invoice_created",
        "data": {
            "amount": invoice_data.get("amount"),
            "invoice_number": invoice_data.get("invoice_number"),
            "message": f"Invoice {invoice_data.get('invoice_number', '')} for EC${invoice_data.get('amount', 0)} is ready"
        },
        "timestamp": datetime.now(timezone.utc).isoformat()
    })

# Export manager for use in other routes
def get_ws_manager():
    return manager
