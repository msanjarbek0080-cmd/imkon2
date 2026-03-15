from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..core.database import get_db
from ..models.room import Room
from ..models.branch import Branch
from ..schemas.room import RoomCreate, RoomRead, RoomUpdate
from .deps import get_current_user

router = APIRouter(prefix="/rooms", tags=["rooms"])


@router.get("/", response_model=list[RoomRead])
def get_rooms(branch_id: int = None, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    """Filialning barcha honalarini olish"""
    query = db.query(Room)
    if branch_id:
        query = query.filter(Room.branch_id == branch_id)
    return query.all()


@router.post("/", response_model=RoomRead)
def create_room(room: RoomCreate, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    """Yangi hona yaratish"""
    if current_user.role not in ['admin', 'manager']:
        raise HTTPException(status_code=403, detail="Faqat admin va manager hona yarata oladi")
    
    # Filial mavjudligini tekshiring
    branch = db.query(Branch).filter(Branch.id == room.branch_id).first()
    if not branch:
        raise HTTPException(status_code=404, detail="Filial topilmadi")
    
    db_room = Room(**room.model_dump())
    db.add(db_room)
    db.commit()
    db.refresh(db_room)
    return db_room


@router.put("/{room_id}", response_model=RoomRead)
def update_room(room_id: int, room: RoomUpdate, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    """Honani yangilash"""
    if current_user.role not in ['admin', 'manager']:
        raise HTTPException(status_code=403, detail="Faqat admin va manager hona yangilashi oladi")
    
    db_room = db.query(Room).filter(Room.id == room_id).first()
    if not db_room:
        raise HTTPException(status_code=404, detail="Hona topilmadi")
    
    update_data = room.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(db_room, key, value)
    
    db.commit()
    db.refresh(db_room)
    return db_room


@router.delete("/{room_id}")
def delete_room(room_id: int, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    """Honani o'chirish"""
    if current_user.role not in ['admin', 'manager']:
        raise HTTPException(status_code=403, detail="Faqat admin va manager hona o'chira oladi")
    
    db_room = db.query(Room).filter(Room.id == room_id).first()
    if not db_room:
        raise HTTPException(status_code=404, detail="Hona topilmadi")
    
    db.delete(db_room)
    db.commit()
    return {"message": "Hona o'chirildi"}
