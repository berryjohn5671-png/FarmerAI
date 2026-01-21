import { useState, useEffect, useRef } from 'react';
import { processMessage, startNewCampaign, getCurrentDraft, getConversationHistory, resetAgent } from '../agent/campaignAgent.js';
import './CampaignBuilder.css';

export default function CampaignBuilder({ apiKey, onCampaignCreated }) {
    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState('');
    const [draft, setDraft] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState(null);
    const [marketingMessage, setMarketingMessage] = useState(null);
    const [posterUrl, setPosterUrl] = useState(null);
    const [copySuccess, setCopySuccess] = useState(false);
    const messagesEndRef = useRef(null);

    useEffect(() => {
        // Start with initial greeting
        const initial = startNewCampaign();
        setMessages([{ role: 'assistant', content: initial.message }]);
        setDraft(initial.draft);
        setMarketingMessage(null);
        setPosterUrl(null);
    }, []);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const handleSend = async () => {
        if (!input.trim() || isLoading) return;

        if (!apiKey) {
            setError('Please add your OpenRouter API key in settings first.');
            return;
        }

        const userMessage = input.trim();
        setInput('');
        setMessages(prev => [...prev, { role: 'user', content: userMessage }]);
        setIsLoading(true);
        setError(null);

        try {
            const result = await processMessage(userMessage, apiKey);
            setMessages(prev => [...prev, { role: 'assistant', content: result.message }]);
            setDraft(result.draft);

            if (result.campaignCreated) {
                setMarketingMessage(result.marketingMessage || result.campaignCreated.marketing_message);
                setPosterUrl(result.posterUrl || result.campaignCreated.poster_url);
                onCampaignCreated?.(result.campaignCreated);
            }
        } catch (err) {
            setError(err.message);
            setMessages(prev => [...prev, {
                role: 'assistant',
                content: "I'm sorry, I had trouble processing that. Could you try again?"
            }]);
        } finally {
            setIsLoading(false);
        }
    };

    const handleStartNew = () => {
        resetAgent();
        const initial = startNewCampaign();
        setMessages([{ role: 'assistant', content: initial.message }]);
        setDraft(initial.draft);
        setMarketingMessage(null);
        setPosterUrl(null);
        setError(null);
        setCopySuccess(false);
    };

    const handleKeyPress = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    };

    const handleCopyMessage = async () => {
        if (marketingMessage) {
            try {
                await navigator.clipboard.writeText(marketingMessage);
                setCopySuccess(true);
                setTimeout(() => setCopySuccess(false), 2000);
            } catch (err) {
                console.error('Failed to copy:', err);
            }
        }
    };

    const handleDownloadPoster = async () => {
        if (posterUrl) {
            try {
                const response = await fetch(posterUrl);
                const blob = await response.blob();
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `campaign-poster-${Date.now()}.jpg`;
                document.body.appendChild(a);
                a.click();
                window.URL.revokeObjectURL(url);
                document.body.removeChild(a);
            } catch (err) {
                console.error('Failed to download poster:', err);
                // Fallback for cross-origin issues - open in new tab
                window.open(posterUrl, '_blank');
            }
        }
    };

    const formatDraftValue = (value, fallback = 'Not set') => {
        if (value === null || value === undefined || value === '') {
            return <span className="draft-empty">{fallback}</span>;
        }
        return <span className="draft-filled">{value}</span>;
    };

    return (
        <div className="campaign-builder">
            <div className="chat-section">
                <div className="chat-header">
                    <h2>🌾 Campaign Assistant</h2>
                    <button className="new-campaign-btn" onClick={handleStartNew}>
                        + New Campaign
                    </button>
                </div>

                <div className="messages-container">
                    {messages.map((msg, index) => (
                        <div key={index} className={`message ${msg.role}`}>
                            <div className="message-content">
                                {msg.content}
                            </div>
                        </div>
                    ))}
                    {isLoading && (
                        <div className="message assistant">
                            <div className="message-content loading">
                                <span className="typing-indicator">
                                    <span></span><span></span><span></span>
                                </span>
                            </div>
                        </div>
                    )}
                    <div ref={messagesEndRef} />
                </div>

                {error && (
                    <div className="error-banner">
                        {error}
                    </div>
                )}

                <div className="input-section">
                    <textarea
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyPress={handleKeyPress}
                        placeholder="Tell me about what you want to sell..."
                        disabled={isLoading}
                        rows={2}
                    />
                    <button
                        onClick={handleSend}
                        disabled={isLoading || !input.trim()}
                        className="send-btn"
                    >
                        Send
                    </button>
                </div>
            </div>

            <div className="draft-section">
                <h3>📋 Campaign Draft</h3>
                <div className="draft-card">
                    <div className="draft-field">
                        <label>Product</label>
                        {formatDraftValue(draft?.product_name)}
                    </div>
                    <div className="draft-field">
                        <label>Price</label>
                        {formatDraftValue(draft?.price ? `$${draft.price}` : null)}
                    </div>
                    <div className="draft-field">
                        <label>Unit</label>
                        {formatDraftValue(draft?.unit)}
                    </div>
                    <div className="draft-field">
                        <label>Available Quantity</label>
                        {formatDraftValue(draft?.available_quantity)}
                    </div>
                    <div className="draft-field">
                        <label>Order Deadline</label>
                        {formatDraftValue(draft?.order_deadline, 'No deadline')}
                    </div>
                    <div className="draft-field">
                        <label>Additional Info</label>
                        {formatDraftValue(draft?.additional_info, 'None')}
                    </div>
                </div>

                {marketingMessage ? (
                    <div className="marketing-message-section">
                        <h4>📣 Marketing Message</h4>
                        <p className="marketing-hint">Copy and send this to your customers:</p>
                        <div className="marketing-message-card">
                            <p>{marketingMessage}</p>
                            <button
                                className="copy-btn"
                                onClick={handleCopyMessage}
                            >
                                {copySuccess ? '✓ Copied!' : '📋 Copy'}
                            </button>
                        </div>

                        {posterUrl && (
                            <div className="poster-section">
                                <h4>🎨 Campaign Poster</h4>
                                <div className="poster-card">
                                    <img src={posterUrl} alt="Campaign Poster" className="poster-image" />
                                    <button
                                        className="download-btn"
                                        onClick={handleDownloadPoster}
                                    >
                                        ⬇️ Download Poster
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                ) : (
                    <p className="draft-hint">
                        Chat with the assistant to fill in your campaign details.
                        Say "confirm" when you're ready to finalize.
                    </p>
                )}
            </div>
        </div>
    );
}

