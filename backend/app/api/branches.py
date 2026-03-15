from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from ..schemas.branch import BranchCreate, BranchRead, BranchUpdate
from ..core.database import get_db
from ..models import Branch
from ..models.room import Room
from .deps import require_role

router = APIRouter(prefix="/branches", tags=["branches"])


@router.get("", response_model=list[BranchRead])
def get_branches(db: Session = Depends(get_db)):
    """Barcha filiallarni olish"""
    branches = db.query(Branch).filter(Branch.deleted_at == None).all()
    return branches


@router.post("", response_model=BranchRead, dependencies=[Depends(require_role("admin"))])
def create_branch(payload: BranchCreate, db: Session = Depends(get_db)):
    """Yangi filial yaratish (admin uchun) - xonalar bilan birga"""
    # Duplicate check
    existing = db.query(Branch).filter(
        Branch.name == payload.name,
        Branch.center == payload.center,
        Branch.deleted_at == None
    ).first()
    
    if existing:
        raise HTTPException(status_code=400, detail="Bunday filial allaqachon mavjud")
    
    # Filial yaratish
    branch = Branch(
        name=payload.name,
        center=payload.center,
        address=payload.address,
        phone=payload.phone,
        latitude=payload.latitude,
        longitude=payload.longitude
    )
    db.add(branch)
    db.commit()
    db.refresh(branch)
    
    # Xonalar yaratish (agar mavjud bo'lsa)
    if payload.rooms:
        for room_data in payload.rooms:
            room = Room(
                name=room_data.name,
                branch_id=branch.id,
                capacity=room_data.capacity
            )
            db.add(room)
        db.commit()
    
    return branch


@router.delete("/{branch_id}", dependencies=[Depends(require_role("admin"))])
def delete_branch(branch_id: int, db: Session = Depends(get_db)):
    """Filial o'chirish (admin uchun)"""
    from datetime import datetime
    
    branch = db.query(Branch).filter(Branch.id == branch_id).first()
    if not branch:
        raise HTTPException(status_code=404, detail="Filial topilmadi")
    
    branch.deleted_at = datetime.utcnow()
    db.commit()
    return {"message": "Filial o'chirildi"}


@router.put("/{branch_id}", response_model=BranchRead, dependencies=[Depends(require_role("admin"))])
def update_branch(branch_id: int, payload: BranchUpdate, db: Session = Depends(get_db)):
    """Filial tahrirlash (admin uchun)"""
    branch = db.query(Branch).filter(Branch.id == branch_id, Branch.deleted_at == None).first()
    if not branch:
        raise HTTPException(status_code=404, detail="Filial topilmadi")
    
    # Faqat berilgan maydonlarni yangilash
    update_data = payload.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(branch, key, value)
    
    db.commit()
    db.refresh(branch)
    return branch


@router.get("/{branch_id}/rooms", dependencies=[Depends(require_role("admin", "manager"))])
def get_branch_rooms(branch_id: int, db: Session = Depends(get_db)):
    """Filial xonalarini olish"""
    branch = db.query(Branch).filter(Branch.id == branch_id).first()
    if not branch:
        raise HTTPException(status_code=404, detail="Filial topilmadi")
    
    rooms = db.query(Room).filter(Room.branch_id == branch_id).all()
    return [{"id": r.id, "name": r.name, "capacity": r.capacity} for r in rooms]


@router.get("/deleted-branches", response_model=list[BranchRead], dependencies=[Depends(require_role("admin"))])
def get_deleted_branches(db: Session = Depends(get_db)):
    """O'chirilgan filiallarni olish"""
    deleted_branches = db.query(Branch).filter(Branch.deleted_at != None).all()
    return deleted_branches


@router.post("/{branch_id}/restore", dependencies=[Depends(require_role("admin"))])
def restore_branch(branch_id: int, db: Session = Depends(get_db)):
    """O'chirilgan filialni tiklash"""
    branch = db.query(Branch).filter(Branch.id == branch_id).first()
    
    if not branch:
        raise HTTPException(status_code=404, detail="Filial topilmadi")
    
    branch.deleted_at = None
    db.commit()
    return {"message": "Filial tiklandi"}

