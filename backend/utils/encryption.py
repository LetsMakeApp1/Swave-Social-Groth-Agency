# Encryption utilities for secure credential storage
import os
import base64
from cryptography.fernet import Fernet
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC
import logging

logger = logging.getLogger(__name__)

# Get or generate encryption key
def get_encryption_key():
    """Get encryption key from environment or generate one"""
    key = os.environ.get('ENCRYPTION_KEY')
    if not key:
        # Generate a key from a secret (in production, this should be a proper secret)
        secret = os.environ.get('JWT_SECRET', 'swave-default-secret-change-in-production')
        salt = b'swave_credential_salt_v1'
        kdf = PBKDF2HMAC(
            algorithm=hashes.SHA256(),
            length=32,
            salt=salt,
            iterations=100000,
        )
        key = base64.urlsafe_b64encode(kdf.derive(secret.encode()))
    else:
        key = key.encode() if isinstance(key, str) else key
    return key

# Initialize Fernet cipher
_fernet = None

def get_fernet():
    global _fernet
    if _fernet is None:
        _fernet = Fernet(get_encryption_key())
    return _fernet

def encrypt_credential(plaintext: str) -> str:
    """Encrypt a credential string"""
    if not plaintext:
        return None
    try:
        fernet = get_fernet()
        encrypted = fernet.encrypt(plaintext.encode())
        return base64.urlsafe_b64encode(encrypted).decode()
    except Exception as e:
        logger.error(f"Encryption error: {e}")
        raise ValueError("Failed to encrypt credential")

def decrypt_credential(encrypted: str) -> str:
    """Decrypt a credential string"""
    if not encrypted:
        return None
    try:
        fernet = get_fernet()
        decoded = base64.urlsafe_b64decode(encrypted.encode())
        decrypted = fernet.decrypt(decoded)
        return decrypted.decode()
    except Exception as e:
        logger.error(f"Decryption error: {e}")
        raise ValueError("Failed to decrypt credential")

def mask_credential(credential: str, show_chars: int = 4) -> str:
    """Mask a credential for display purposes"""
    if not credential or len(credential) <= show_chars:
        return "****"
    return credential[:show_chars] + "*" * (len(credential) - show_chars)
