from fastapi import APIRouter, Request, HTTPException
from pydantic import BaseModel
from typing import Optional, Dict, Any
import hashlib
import requests

router = APIRouter(prefix="/auth", tags=["auth"])

# In-memory session and registered accounts store
current_session: Dict[str, Any] = {
    "user": None,
    "profile": None,
    "github_profile": None,
}
registered_accounts: Dict[str, Dict[str, Any]] = {}


def _hash_password(password: str) -> str:
    return hashlib.sha256(password.encode("utf-8")).hexdigest()


def _normalize_role(role: Optional[str]) -> str:
    r = (role or "STUDENT").upper()
    if r in ("COLLEGE_ADMIN", "COLLEGE"):
        return "COLLEGE_ADMIN"
    if r == "RECRUITER":
        return "RECRUITER"
    return "STUDENT"


def _split_name(raw_name: Optional[str], fallback_email: str) -> tuple[str, str]:
    cleaned = (raw_name or "").strip()
    if cleaned:
        parts = cleaned.split(None, 1)
        return parts[0], (parts[1] if len(parts) > 1 else "")
    prefix = fallback_email.split("@")[0]
    parts = [p for p in prefix.replace("_", ".").replace("-", ".").split(".") if p]
    first = parts[0].capitalize() if parts else "User"
    last = parts[1].capitalize() if len(parts) > 1 else ""
    return first, last


class LoginRequest(BaseModel):
    identifier: Optional[str] = None
    email: Optional[str] = None
    password: Optional[str] = None
    role: Optional[str] = "STUDENT"


class GitHubAuthRequest(BaseModel):
    username: str
    token: Optional[str] = None
    code: Optional[str] = None


class RegisterRequest(BaseModel):
    email: str
    password: str
    role: Optional[str] = "STUDENT"
    firstName: Optional[str] = None
    lastName: Optional[str] = None
    fullName: Optional[str] = None
    collegeName: Optional[str] = None
    contactPerson: Optional[str] = None
    recruiterName: Optional[str] = None
    phone: Optional[str] = None
    college: Optional[str] = None
    studentId: Optional[str] = None
    collegeId: Optional[str] = None
    course: Optional[str] = None
    graduationYear: Optional[int] = None
    department: Optional[str] = None
    targetRole: Optional[str] = None
    institutionName: Optional[str] = None
    company: Optional[str] = None
    companyName: Optional[str] = None
    designation: Optional[str] = None

@router.get("/me")
@router.post("/me")
def get_current_user():
    return {
        "user": current_session["user"],
        "profile": current_session["profile"],
    }

@router.post("/login")
def login(payload: Optional[LoginRequest] = None):
    if not payload:
        raise HTTPException(status_code=400, detail="Email and password are required.")

    identifier = (payload.identifier or payload.email or "").strip()
    if not identifier:
        raise HTTPException(status_code=400, detail="Please enter your email address or ID.")
    if not payload.password:
        raise HTTPException(status_code=400, detail="Please enter your password.")

    key = identifier.lower()
    existing = registered_accounts.get(key)
    if existing:
        if existing["password_hash"] != _hash_password(payload.password):
            raise HTTPException(status_code=401, detail="Incorrect password for this account.")
        user_obj = dict(existing["user"])
        if payload.role:
            user_obj["role"] = _normalize_role(payload.role)
    else:
        role = _normalize_role(payload.role)
        first_name, last_name = _split_name(None, identifier)
        user_obj = {
            "id": 1,
            "email": identifier,
            "firstName": first_name,
            "lastName": last_name,
            "role": role,
        }

    current_session["user"] = user_obj

    return {
        "token": "careeros_jwt_token_sample",
        "user": user_obj,
    }

@router.post("/github")
def login_with_github(payload: GitHubAuthRequest):
    username = payload.username.strip().replace("https://github.com/", "").replace("/", "")
    if not username:
        raise HTTPException(status_code=400, detail="GitHub username is required.")

    # Query official GitHub API
    headers = {
        "User-Agent": "Career-OS-Platform",
        "Accept": "application/vnd.github.v3+json",
    }
    if payload.token and payload.token.strip():
        headers["Authorization"] = f"Bearer {payload.token.strip()}"

    try:
        gh_res = requests.get(f"https://api.github.com/users/{username}", headers=headers, timeout=10)
        if gh_res.status_code == 404:
            raise HTTPException(status_code=404, detail=f'GitHub user "{username}" not found.')
        if gh_res.status_code in [403, 429]:
            # Rate limited by GitHub unauthenticated API
            raise HTTPException(status_code=429, detail="GitHub API rate limit reached. Please provide a Personal Access Token (PAT) or use demo handles.")
        if gh_res.status_code != 200:
            raise HTTPException(status_code=400, detail="Unable to verify GitHub account. Please try again.")

        gh_data = gh_res.json()

        # Fetch repositories
        repos_res = requests.get(f"https://api.github.com/users/{username}/repos?sort=updated&per_page=10", headers=headers, timeout=10)
        repos = []
        languages = {}
        if repos_res.status_code == 200:
            for r in repos_res.json():
                lang = r.get("language")
                if lang:
                    languages[lang] = languages.get(lang, 0) + 1
                repos.append({
                    "id": r.get("id"),
                    "name": r.get("name"),
                    "description": r.get("description") or "No description provided",
                    "language": lang or "Other",
                    "stars": r.get("stargazers_count", 0),
                    "forks": r.get("forks_count", 0),
                    "html_url": r.get("html_url"),
                    "updated_at": r.get("updated_at"),
                })

        top_langs = sorted(languages.keys(), key=lambda l: languages[l], reverse=True)[:5]

        # Extract name
        full_name = gh_data.get("name") or username
        parts = full_name.split(" ", 1)
        first_name = parts[0]
        last_name = parts[1] if len(parts) > 1 else "Dev"

        user_obj = {
            "id": 1,
            "email": gh_data.get("email") or f"{username}@users.noreply.github.com",
            "firstName": first_name,
            "lastName": last_name,
            "role": "STUDENT",
            "avatarUrl": gh_data.get("avatar_url"),
            "githubUsername": username,
        }
        current_session["user"] = user_obj

        github_profile = {
            "id": 1,
            "username": username,
            "profileUrl": gh_data.get("html_url") or f"https://github.com/{username}",
            "verified": True,
            "connectedAt": "2026-09-23T11:00:00Z",
            "data": {
                "name": full_name,
                "bio": gh_data.get("bio") or "",
                "avatar_url": gh_data.get("avatar_url"),
                "public_repos": gh_data.get("public_repos", len(repos)),
                "followers": gh_data.get("followers", 0),
                "following": gh_data.get("following", 0),
                "topLanguages": top_langs,
                "repos": repos,
            }
        }
        current_session["github_profile"] = github_profile

        return {
            "token": "careeros_jwt_token_sample",
            "user": user_obj,
            "github": github_profile,
            "message": f"Successfully authenticated as @{username} via GitHub!"
        }

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to access GitHub data: {str(e)}")

@router.post("/register")
def register(payload: Optional[RegisterRequest] = None):
    if not payload or not payload.email.strip():
        raise HTTPException(status_code=400, detail="Email address is required.")
    if not payload.password or len(payload.password) < 8:
        raise HTTPException(status_code=400, detail="Password must be at least 8 characters long.")

    email = payload.email.strip().lower()
    role = _normalize_role(payload.role)
    combined_explicit = " ".join(p for p in [payload.firstName, payload.lastName] if p).strip()
    display_name = (
        combined_explicit
        or payload.fullName
        or payload.contactPerson
        or payload.recruiterName
        or payload.collegeName
        or ""
    )
    first_name, last_name = _split_name(display_name, email)

    user_obj = {
        "id": len(registered_accounts) + 1,
        "email": email,
        "firstName": first_name,
        "lastName": last_name,
        "role": role,
        "institutionName": payload.institutionName or payload.collegeName or payload.college,
        "companyName": payload.companyName or payload.company,
        "department": payload.department or payload.course,
        "targetRole": payload.targetRole,
    }
    registered_accounts[email] = {
        "user": user_obj,
        "password_hash": _hash_password(payload.password),
    }
    current_session["user"] = user_obj

    return {
        "status": "success",
        "token": "careeros_jwt_token_sample",
        "user": user_obj,
    }

@router.post("/logout")
def logout():
    current_session["user"] = None
    current_session["github_profile"] = None
    return {"status": "success"}

@router.post("/requestPasswordReset")
def request_password_reset():
    return {"message": "Password reset instructions have been sent to your email."}
