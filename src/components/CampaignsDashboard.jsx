import { useState, useEffect } from 'react';
import { getAllCampaigns, endCampaign, subscribe, getRemainingQuantity } from '../state/appState.js';
import ConfirmModal from './ConfirmModal.jsx';
import './CampaignsDashboard.css';

export default function CampaignsDashboard() {
    const [campaigns, setCampaigns] = useState([]);
    const [confirmModalOpen, setConfirmModalOpen] = useState(false);
    const [campaignToEnd, setCampaignToEnd] = useState(null);

    useEffect(() => {
        // Initial load
        setCampaigns(getAllCampaigns());

        // Subscribe to changes
        const unsubscribe = subscribe(() => {
            setCampaigns(getAllCampaigns());
        });

        return unsubscribe;
    }, []);

    const handleEndCampaignClick = (id) => {
        setCampaignToEnd(id);
        setConfirmModalOpen(true);
    };

    const handleConfirmEnd = () => {
        if (campaignToEnd) {
            endCampaign(campaignToEnd);
            setCampaignToEnd(null);
            setConfirmModalOpen(false);
        }
    };

    return (
        <div className="campaigns-dashboard">
            <div className="dashboard-header">
                <h2>📊 Your Campaigns</h2>
            </div>

            {campaigns.length === 0 ? (
                <div className="empty-state">
                    <span className="empty-icon">🌾</span>
                    <p>No campaigns yet. Start a chat to create one!</p>
                </div>
            ) : (
                <div className="table-container">
                    <table className="campaigns-table">
                        <thead>
                            <tr>
                                <th>Product</th>
                                <th>Price</th>
                                <th>Available</th>
                                <th>Deadline</th>
                                <th>Status</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {campaigns.map(campaign => (
                                <tr key={campaign.id}>
                                    <td>
                                        <strong>{campaign.product_name}</strong>
                                        {campaign.additional_info && (
                                            <div style={{ fontSize: '0.8rem', color: '#666' }}>
                                                {campaign.additional_info.substring(0, 30)}
                                                {campaign.additional_info.length > 30 ? '...' : ''}
                                            </div>
                                        )}
                                    </td>
                                    <td>${campaign.price} / {campaign.unit}</td>
                                    <td>
                                        {getRemainingQuantity(campaign.id)} / {campaign.available_quantity} {campaign.unit}
                                    </td>
                                    <td>{campaign.order_deadline || 'None'}</td>
                                    <td>
                                        <span className={`status-badge ${campaign.status}`}>
                                            {campaign.status === 'confirmed' ? 'Active' : campaign.status}
                                        </span>
                                    </td>
                                    <td>
                                        {campaign.status === 'confirmed' && (
                                            <button
                                                className="action-btn end-btn"
                                                onClick={() => handleEndCampaignClick(campaign.id)}
                                            >
                                                End Campaign
                                            </button>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            <ConfirmModal
                isOpen={confirmModalOpen}
                title="End Campaign?"
                message="Are you sure you want to end this campaign? Orders can still be viewed, but no new orders can be added."
                onConfirm={handleConfirmEnd}
                onCancel={() => setConfirmModalOpen(false)}
            />
        </div>
    );
}
