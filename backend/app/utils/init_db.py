from sqlalchemy.orm import Session

from app.core.security import get_password_hash
from app.models.user import User


def init_admin_user(db: Session) -> None:
    """Initialize admin user if not exists"""
    admin = db.query(User).filter(User.username == "admin").first()
    if not admin:
        admin = User(
            username="admin",
            password_hash=get_password_hash("admin123"),
            real_name="管理员",
            role="admin",
            is_active=True,
        )
        db.add(admin)
        db.commit()
        print("Admin user created: admin / admin123")
