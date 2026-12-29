import os
from pathlib import Path
from urllib.parse import urlparse, unquote

import cloudinary
from dotenv import load_dotenv

ENV_PATH = Path(__file__).resolve().parents[2] / ".env"
load_dotenv(dotenv_path=ENV_PATH, override=True)

cloudinary_url = os.getenv("CLOUDINARY_URL")

if not cloudinary_url:
    raise RuntimeError("CLOUDINARY_URL is not configured")

parsed_url = urlparse(cloudinary_url)

cloud_name = parsed_url.hostname
api_key = unquote(parsed_url.username or "")
api_secret = unquote(parsed_url.password or "")

if not all([cloud_name, api_key, api_secret]):
    raise RuntimeError("Invalid Cloudinary credentials")

cloudinary.config(
    cloud_name=cloud_name,
    api_key=api_key,
    api_secret=api_secret,
    secure=True
)
