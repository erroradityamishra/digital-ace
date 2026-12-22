from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes.auth import router as auth_router
from app.api.routes.profile import router as profile_router
from app.api.routes.recommendations import router as recommendations_router
from app.api.routes.resources import router as resources_router
from app.api.routes.mentor import router as mentor_router
from app.api.routes.roadmap_progress import router as roadmap_progress_router
from app.core.config import settings

app = FastAPI(title=settings.app_name)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


app.include_router(auth_router)
app.include_router(profile_router)
app.include_router(recommendations_router)
app.include_router(resources_router)
app.include_router(mentor_router)
app.include_router(roadmap_progress_router)


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok", "service": "digital-ace-api"}
