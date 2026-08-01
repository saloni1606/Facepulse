"""
Face Recognition Utilities using InsightFace.

Features:
- InsightFace buffalo_l model
- 512-dimensional embeddings
- Cosine similarity matching
- Multiple image averaging
- Employee identification
"""

import base64
import io
import logging
import pickle
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

from insightface.app import FaceAnalysis

logger = logging.getLogger(__name__)

# ------------------------------------------------------------
# Initialize InsightFace
# ------------------------------------------------------------

try:
    face_app = FaceAnalysis(
        name="buffalo_l",
        providers=["CPUExecutionProvider"]
    )

    face_app.prepare(
        ctx_id=0,
        det_size=(640, 640)
    )

    INSIGHTFACE_AVAILABLE = True
    logger.info("InsightFace initialized successfully.")

except Exception as e:
    INSIGHTFACE_AVAILABLE = False
    logger.exception(f"Unable to initialize InsightFace: {e}")


# ------------------------------------------------------------
# Helper Functions
# ------------------------------------------------------------

def normalize_embedding(embedding: np.ndarray) -> np.ndarray:
    """
    Normalize embedding using L2 normalization.
    """
    norm = np.linalg.norm(embedding)

    if norm == 0:
        return embedding

    return embedding / norm


def cosine_similarity(vec1: np.ndarray, vec2: np.ndarray) -> float:
    """
    Cosine similarity between two normalized vectors.
    """

    vec1 = normalize_embedding(vec1)
    vec2 = normalize_embedding(vec2)

    return float(np.dot(vec1, vec2))


def decode_image_bytes(image_bytes: bytes):
    """
    Convert raw image bytes into OpenCV BGR image.
    """

    nparr = np.frombuffer(image_bytes, np.uint8)

    image = cv2.imdecode(
        nparr,
        cv2.IMREAD_COLOR
    )

    return image


def decode_base64_image(base64_string: str):
    """
    Decode base64 image sent by frontend.
    """

    if "," in base64_string:
        base64_string = base64_string.split(",")[1]

    image_bytes = base64.b64decode(base64_string)

    return decode_image_bytes(image_bytes)


def get_face_embedding(image):
    """
    Detect face and return normalized 512-d embedding.
    """

    if not INSIGHTFACE_AVAILABLE:
        return None

    faces = face_app.get(image)

    if len(faces) == 0:
        return None

    if len(faces) > 1:
        logger.warning("Multiple faces detected. Using first face.")

    embedding = faces[0].embedding.astype(np.float32)

    return normalize_embedding(embedding)
def encode_face(image_path: str) -> np.ndarray | None:
    """
    Generate a normalized 512-dimensional embedding from an image file.
    """

    print(f"\n===== encode_face() =====")
    print(f"Image path: {image_path}")

    if not INSIGHTFACE_AVAILABLE:
        print("InsightFace NOT available")
        return None

    try:
        image = cv2.imread(image_path)

        if image is None:
            print("cv2.imread() FAILED")
            return None

        print(f"Image shape: {image.shape}")

        faces = face_app.get(image)

        print(f"Faces detected: {len(faces)}")

        if len(faces) == 0:
            print("No face detected")
            return None

        embedding = normalize_embedding(
            faces[0].embedding.astype(np.float32)
        )

        print(f"Embedding shape: {embedding.shape}")

        return embedding

    except Exception as e:
        print("encode_face exception:", e)
        logger.exception(e)
        return None


def get_embedding_from_base64(base64_str: str) -> np.ndarray | None:
    """
    Generate a normalized embedding from a base64 image.
    """

    if not INSIGHTFACE_AVAILABLE:
        logger.error("InsightFace not available.")
        return None

    try:
        image = decode_base64_image(base64_str)

        if image is None:
            logger.error("Unable to decode image.")
            return None

        embedding = get_face_embedding(image)

        if embedding is None:
            logger.warning("No face detected.")
            return None

        return embedding

    except Exception as e:
        logger.exception(f"get_embedding_from_base64() failed: {e}")
        return None
def verify_face(
    image_bytes: bytes,
    known_encoding: np.ndarray,
    threshold: float = 0.60
) -> tuple:
    """
    Verify whether a captured face matches a known embedding.
    Returns:
        (is_match, confidence)
    """

    if not INSIGHTFACE_AVAILABLE:
        return False, 0.0

    try:
        image = decode_image_bytes(image_bytes)

        if image is None:
            print("Image decode failed")
            return False, 0.0

        print("Image shape:", image.shape)

        faces = face_app.get(image)

        print("Faces detected:", len(faces))

        if len(faces) == 0:
            print("No face detected by InsightFace")
            return False, 0.0

        live_embedding = normalize_embedding(
            faces[0].embedding.astype(np.float32)
        )

        similarity = cosine_similarity(
            live_embedding,
            known_encoding
        )

        print("=" * 40)
        print("Similarity:", similarity)
        print("Threshold:", threshold)
        print("Verified:", similarity >= threshold)
        print("=" * 40)

        logger.info(f"Similarity = {similarity:.4f}")

        return similarity >= threshold, round(similarity, 4)

    except Exception as e:
        logger.exception(f"verify_face() failed: {e}")
        return False, 0.0

def identify_face(
    image_bytes: bytes,
    threshold: float = 0.60
):
    """
    Identify an employee from all registered embeddings.
    """

    if not INSIGHTFACE_AVAILABLE:
        return None

    known_faces = get_all_known_encodings()

    if not known_faces:
         print("\n===== Known Employees =====")
         print(f"Total registered: {len(known)}")

         for emp_id in known_faces:
             print(emp_id)
         return None

    try:
        image = decode_image_bytes(image_bytes)

        if image is None:
            return None

        live_embedding = get_face_embedding(image)

        if live_embedding is None:
            return None

        best_match = None
        best_similarity = -1.0

        for emp_id, data in known_faces.items():


            similarity = cosine_similarity(
                live_embedding,
                data["encoding"]
            )
            print(f"{emp_id}: {similarity:.4f}")
            if similarity > best_similarity:
                best_similarity = similarity

                best_match = {
                    "employee_id": emp_id,
                    "name": data["name"],
                    "confidence": round(similarity, 4),
                    "distance": round(1 - similarity, 4),
                }

        if best_match and best_similarity >= threshold:
            print(f"Best similarity = {best_similarity}")
            return best_match

        return None

    except Exception as e:
        logger.exception(f"identify_face() failed: {e}")
        return None
def get_all_known_encodings():
    """
    Load all registered employee embeddings from the database.
    """

    from core.models import Employee

    employees = (
        Employee.objects
        .filter(is_face_registered=True)
        .exclude(face_encoding=None)
    )

    known = {}

    for employee in employees:

        try:
            embedding = pickle.loads(employee.face_encoding)

            known[employee.employee_id] = {
                "encoding": embedding,
                "name": employee.full_name,
                "employee_id": employee.employee_id,
            }

        except Exception as e:
            logger.exception(
                f"Unable to load embedding for "
                f"{employee.employee_id}: {e}"
            )

    return known


def average_and_normalize_embeddings(encodings_list):
    """
    Average multiple embeddings and normalize them.

    This improves robustness during employee registration.
    """

    valid = [
        e for e in encodings_list
        if e is not None
    ]

    if not valid:
        return None

    avg = np.mean(valid, axis=0)

    return normalize_embedding(avg)        
    