import random
from pathlib import Path

from fastapi import (
    FastAPI,
    HTTPException,
    status,
    Form,
)
from fastapi.middleware.cors import CORSMiddleware

from langchain_ollama import OllamaEmbeddings

from sklearn.metrics.pairwise import cosine_similarity

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

embeddings = OllamaEmbeddings(model="mxbai-embed-large")
embeddings_path = Path("words_embeddings.txt")
embedded_words = embeddings_path.read_text().splitlines()

embedded_word = None
scores = {}
all_similarities = []
word_to_rank = {}
secret_word = None


@app.get("/generate-word", status_code=status.HTTP_200_OK)
async def generate_word():
    global embedded_word, secret_word, all_similarities, scores, word_to_rank
    secret_word = random.choice(embedded_words).split("\t")[0]
    print(f"Secret word: {secret_word}")
    embedded_word = embeddings.embed_query(secret_word)
    all_similarities = []
    for line in embedded_words:
        word, emb = line.split("\t")
        emb = [float(x) for x in emb.split(",")]
        sim = cosine_similarity([embedded_word], [emb])[0][0]
        all_similarities.append((word, sim))
    all_similarities.sort(key=lambda x: x[1], reverse=True)
    word_to_rank = {word: i + 1 for i, (word, _) in enumerate(all_similarities)}
    scores = {}
    return {"msg": "Word generated"}


@app.post("/submit-guess", status_code=status.HTTP_200_OK)
async def submit_guess(guess: str = Form(...)):
    global all_similarities, scores, word_to_rank
    guess = guess.lower()
    rank = word_to_rank.get(guess)
    if rank is None:
        raise HTTPException(status_code=400, detail="Word not in vocabulary")
    embedded_guess = embeddings.embed_query(guess)
    similarity = cosine_similarity([embedded_word], [embedded_guess])[0][0]
    scores[guess] = {"similarity": similarity, "rank": rank}
    return {"result": scores}


@app.get("/reveal-word", status_code=status.HTTP_200_OK)
async def reveal_word():
    if secret_word is None:
        raise HTTPException(status_code=400, detail="No word has been generated yet")
    return {"secret_word": secret_word}
