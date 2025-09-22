import { useEffect, useState, useRef } from "react";
import api from "../Api";

function Home() {
    const [gaveUp, setGaveUp] = useState(false);
    const [revealedSecretWord, setRevealedSecretWord] = useState<string | null>(null);

    const [guess, setGuess] = useState("");
    const [similarityScores, setSimilarityScores] = useState<Record<string, { similarity: number; rank: number }> | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);

    const GenerateWord = async () => {
        setError(null);
        setSimilarityScores(null);
        setGuess("");
        setGaveUp(false);
        setRevealedSecretWord(null);
        setLoading(true);
        try {
            await api.get("/generate-word");
        } catch (error: any) {
            setError("Error generating word");
        }
        setLoading(false);
        setTimeout(() => {
            inputRef.current?.focus();
        }, 100);
    };

    useEffect(() => {
        GenerateWord();
    }, []);

    const HandleSubmit = async () => {
        setError(null);
        if (loading || submitting) return;
        if (guess.trim() === "") {
            setError("Please enter a guess");
            return;
        }
        const formData = new FormData();
        formData.append("guess", guess);
        setSubmitting(true);
        try {
            const response = await api.post("/submit-guess", formData, {
                headers: { "Content-Type": "multipart/form-data" },
            });
            if (response.status === 200 && response.data.result) {
                setSimilarityScores(response.data.result);
                setGuess("");
            }
        } catch (error: any) {
            if (error.response && error.response.data && error.response.data.detail) {
                setError(error.response.data.detail);
            } else {
                setError("Error submitting guess");
            }
        }
        setSubmitting(false);
        setTimeout(() => {
            inputRef.current?.focus();
        }, 100);
    };

    useEffect(() => {
        if (guess !== "") {
            setError(null);
        }
    }, [guess]);

    let hasWon = false;
    if (similarityScores !== null) {
        for (const [word, score] of Object.entries(similarityScores)) {
            if (score.rank === 1) {
                hasWon = true;
                break;
            }
        }
    }
    const guessCount = similarityScores ? Object.keys(similarityScores).length : 0;

    const handleGiveUp = async () => {
        setGaveUp(true);
        try {
            const response = await api.get("/reveal-word");
            if (response.status === 200 && response.data.secret_word) {
                setRevealedSecretWord(response.data.secret_word);
            } else {
                setRevealedSecretWord("(error)");
            }
        } catch (error) {
            setRevealedSecretWord("(error)");
        }
    };

    return (
        <div className="w-screen min-h-screen flex flex-col items-center bg-[#181c23] overflow-x-hidden pb-10" style={{overflowX: 'hidden'}}>
            <h1 className="text-center text-4xl font-bold pt-10 mb-1 tracking-wide text-white">Contexto</h1>
            <div className="w-full max-w-xl flex flex-col items-center mb-2">
                <p className="text-center text-gray-300 text-sm">Lower rank = closer to the secret word. <span className="font-semibold text-green-400">#1 is the secret word!</span></p>
            </div>
            <div className="w-full flex flex-col items-center">
                <div className="w-full max-w-xl flex flex-col sm:flex-row items-center justify-center gap-2 mt-2">
                    <input
                        ref={inputRef}
                        type="text"
                        className="border border-gray-700 rounded-lg px-4 py-3 w-full bg-[#232733] text-white disabled:bg-gray-700 disabled:text-gray-400 text-lg outline-none focus:ring-2 focus:ring-blue-500 transition"
                        placeholder={loading ? "Setting up a new game..." : "Type your guess here..."}
                        value={guess}
                        onChange={(e)=> setGuess(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === "Enter") {
                                HandleSubmit()
                            }
                        }}
                        disabled={hasWon || loading || submitting || gaveUp}
                        aria-label="Type your guess"
                        style={{minWidth: 0}}
                    />
                    <button
                        className="px-5 py-3 bg-gradient-to-br from-red-600 to-pink-600 text-white font-bold rounded-lg shadow hover:from-red-500 hover:to-pink-500 transition disabled:bg-gray-700 disabled:text-gray-400 text-base"
                        onClick={handleGiveUp}
                        disabled={hasWon || loading || submitting || gaveUp || guessCount === 0}
                        aria-label="Give Up"
                        style={{minWidth: '110px'}}
                    >
                        Give Up
                    </button>
                </div>
                <div className="w-full max-w-xl flex justify-end mt-1">
                    <span className="text-gray-400 text-sm">Guesses: <span className="font-bold text-white">{guessCount}</span></span>
                </div>
                {error && (
                    <p className="w-full max-w-xl text-left mt-2 text-red-400 font-semibold">{error}</p>
                )}

                {loading && (!similarityScores || Object.keys(similarityScores).length === 0) && (
                    <div className="w-full max-w-xl mt-4 flex flex-col items-center">
                        <span className="text-lg text-blue-300 font-semibold animate-pulse">Setting up a new game, please wait...</span>
                    </div>
                )}
            </div>

            {hasWon && (
                <div className="w-[90%] max-w-xl mt-4 bg-green-900/30 border border-green-600 rounded-lg shadow p-4 flex flex-col items-center">
                    <span className="text-2xl font-bold text-green-300 mb-2">🎉 Congratulations! You guessed the secret word! 🎉</span>
                    <button
                        className="mt-2 px-6 py-2 bg-green-700 text-white font-semibold rounded hover:bg-green-600 transition disabled:bg-green-900"
                        onClick={() => { setGaveUp(false); GenerateWord(); }}
                        disabled={loading}
                        aria-label="Play Again"
                    >
                        {loading ? 'Setting up...' : 'Play Again'}
                    </button>
                </div>
            )}
 
            {gaveUp && !hasWon && revealedSecretWord && (
                <div className="w-[90%] max-w-xl mt-4 bg-red-900/30 border border-red-600 rounded-lg shadow p-4 flex flex-col items-center">
                    <span className="text-2xl font-bold text-red-300 mb-2">The secret word was: <span className="underline">{revealedSecretWord}</span></span>
                    <button
                        className="mt-2 px-6 py-2 bg-green-700 text-white font-semibold rounded hover:bg-green-600 transition disabled:bg-green-900"
                        onClick={() => { setGaveUp(false); setRevealedSecretWord(null); GenerateWord(); }}
                        disabled={loading}
                        aria-label="Play Again"
                    >
                        {loading ? 'Setting up...' : 'Play Again'}
                    </button>
                </div>
            )}

            {similarityScores !== null && Object.keys(similarityScores).length > 0 && (
                (() => {
                    const latestGuess = Object.keys(similarityScores)[Object.keys(similarityScores).length - 1];
                    const latestRank = similarityScores[latestGuess].rank;
                    return (
                        <div className="w-[90%] max-w-xl mt-4 bg-blue-900/40 border border-blue-700 rounded-lg shadow p-3 flex justify-between items-center">
                            <span className="font-medium text-lg text-white">Latest Guess: <span className="font-bold">{latestGuess}</span></span>
                            <span className="text-blue-300 text-lg">Rank: <span className="font-bold">#{latestRank}</span></span>
                        </div>
                    );
                })()
            )}

            {similarityScores !== null && (
                <div className="w-full max-w-xl mt-6 flex flex-col gap-3">
                    {(() => {
                        if (!similarityScores) return null;
                        const entries = Object.entries(similarityScores) as [string, { similarity: number; rank: number }][];
                        entries.sort((a, b) => a[1].rank - b[1].rank);
                        const maxRank = Math.max(...entries.map(([_, v]) => v.rank));
                        return entries.map(([guess, scoreObj]) => {
                            const rank = scoreObj.rank;
                            // Bar color logic: green for #1, orange for 2-10, pink for others
                            let barColor = "bg-pink-500";
                            if (rank === 1) barColor = "bg-green-500";
                            else if (rank > 1 && rank <= 10) barColor = "bg-orange-400";

                            // Logarithmic bar width: min 10%, max 100%
                            let fillPercent = 10;
                            if (rank === 1) {
                                fillPercent = 100;
                            } else {
                                const minWidth = 10;
                                const logRank = Math.log(rank);
                                const logMax = Math.log(maxRank);
                                fillPercent = Math.max(minWidth, (1 - logRank / logMax) * 100);
                            }

                            return (
                                <div key={guess} className="flex items-center">
                                    <div className="w-full border-2 border-gray-800 rounded-lg h-12 bg-[#232733] flex items-center relative overflow-hidden shadow">
                                        {/* Colored fill bar */}
                                        <div className={`absolute left-0 top-0 h-full ${barColor}`} style={{width: `${fillPercent}%`, borderRadius: '0.5rem 0 0 0.5rem'}}></div>
                                        {/* Guess word */}
                                        <span className="font-bold text-lg text-white pl-5 z-10 truncate max-w-[60vw] md:max-w-[60%]" title={guess}>{guess}</span>
                                        {/* Rank */}
                                        <span className="font-bold text-lg text-white pr-5 z-10 ml-auto">{rank}</span>
                                    </div>
                                </div>
                            );
                        });
                    })()}
                </div>
            )}
        </div>
    );
}

export default Home;