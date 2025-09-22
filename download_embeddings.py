import urllib.request
import os

EMBEDDINGS_URL = "https://drive.google.com/uc?export=download&id=17g12Ng8PNllB9AT3zmhcdYLTCJkand8P"  # <-- Replace with your actual link
DEST_PATH = "words_embeddings.txt"


def download_file(url, dest):
    print(f"Downloading {url} ...")
    urllib.request.urlretrieve(url, dest)
    print(f"Saved to {dest}")


if __name__ == "__main__":
    if os.path.exists(DEST_PATH):
        print(
            f"{DEST_PATH} already exists. Delete it first if you want to re-download."
        )
    else:
        download_file(EMBEDDINGS_URL, DEST_PATH)
