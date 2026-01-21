import { useState, useEffect } from 'react';
import { getConfirmedCampaigns, addOrder } from '../state/appState.js';
import './TestOrderModal.css';

export default function TestOrderModal({ onClose }) {
    const [campaigns, setCampaigns] = useState([]);
    const [selectedCampaign, setSelectedCampaign] = useState('');
    const [customerName, setCustomerName] = useState('');
    const [quantity, setQuantity] = useState('');
    const [error, setError] = useState('');

    useEffect(() => {
        const confirmed = getConfirmedCampaigns();
        setCampaigns(confirmed);
        if (confirmed.length > 0) {
            setSelectedCampaign(confirmed[0].id);
        }
    }, []);

    const handleSubmit = (e) => {
        e.preventDefault();
        setError('');

        if (!selectedCampaign) {
            setError('Please create and confirm a campaign first.');
            return;
        }

        if (!customerName.trim()) {
            setError('Please enter a customer name.');
            return;
        }

        if (!quantity || parseFloat(quantity) <= 0) {
            setError('Please enter a valid quantity.');
            return;
        }

        const campaign = campaigns.find(c => c.id === selectedCampaign);

        try {
            addOrder({
                campaign_id: selectedCampaign,
                customer_name: customerName.trim(),
                quantity: parseFloat(quantity),
                unit: campaign?.unit || ''
            });

            onClose();
        } catch (err) {
            setError(err.message);
        }
    };

    const selectedCampaignData = campaigns.find(c => c.id === selectedCampaign);

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="test-order-modal" onClick={e => e.stopPropagation()}>
                <div className="modal-header">
                    <h3>🧪 Add Test Order</h3>
                    <button className="close-btn" onClick={onClose}>×</button>
                </div>

                {campaigns.length === 0 ? (
                    <div className="no-campaigns">
                        <p>No confirmed campaigns yet.</p>
                        <p>Create and confirm a campaign first using the Campaign Builder.</p>
                    </div>
                ) : (
                    <form onSubmit={handleSubmit}>
                        <div className="form-group">
                            <label>Campaign</label>
                            <select
                                value={selectedCampaign}
                                onChange={e => setSelectedCampaign(e.target.value)}
                            >
                                {campaigns.map(c => (
                                    <option key={c.id} value={c.id}>
                                        {c.product_name} - ${c.price}/{c.unit}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="form-group">
                            <label>Customer Name</label>
                            <input
                                type="text"
                                value={customerName}
                                onChange={e => setCustomerName(e.target.value)}
                                placeholder="e.g., John Smith"
                            />
                        </div>

                        <div className="form-group">
                            <label>Quantity {selectedCampaignData && `(${selectedCampaignData.unit})`}</label>
                            <input
                                type="number"
                                value={quantity}
                                onChange={e => setQuantity(e.target.value)}
                                placeholder="e.g., 5"
                                min="0.1"
                                step="0.1"
                            />
                        </div>

                        {error && <div className="form-error">{error}</div>}

                        <div className="form-actions">
                            <button type="button" className="cancel-btn" onClick={onClose}>
                                Cancel
                            </button>
                            <button type="submit" className="submit-btn">
                                Add Order
                            </button>
                        </div>
                    </form>
                )}
            </div>
        </div>
    );
}
