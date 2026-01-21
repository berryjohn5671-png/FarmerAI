import { useState, useEffect } from 'react';
import {
    getOrdersWithCampaignInfo,
    updateOrderStatus,
    deleteOrder,
    subscribe
} from '../state/appState.js';
import TestOrderModal from './TestOrderModal.jsx';
import './OrdersDashboard.css';

export default function OrdersDashboard() {
    const [orders, setOrders] = useState([]);
    const [showModal, setShowModal] = useState(false);
    const [deleteConfirm, setDeleteConfirm] = useState(null);

    useEffect(() => {
        // Initial load
        setOrders(getOrdersWithCampaignInfo());

        // Subscribe to state changes
        const unsubscribe = subscribe(() => {
            setOrders(getOrdersWithCampaignInfo());
        });

        return unsubscribe;
    }, []);

    const handleMarkDone = (orderId) => {
        updateOrderStatus(orderId, 'done');
    };

    const handleDelete = (orderId) => {
        setDeleteConfirm(orderId);
    };

    const confirmDelete = () => {
        if (deleteConfirm) {
            deleteOrder(deleteConfirm);
            setDeleteConfirm(null);
        }
    };

    const cancelDelete = () => {
        setDeleteConfirm(null);
    };

    return (
        <div className="orders-dashboard">
            <div className="dashboard-header">
                <div>
                    <h2>📦 Orders Dashboard</h2>
                    <p className="subtitle">Manage all your incoming orders in one place</p>
                </div>
                <button className="add-order-btn" onClick={() => setShowModal(true)}>
                    + Add Test Order
                </button>
            </div>

            {orders.length === 0 ? (
                <div className="empty-state">
                    <div className="empty-icon">📋</div>
                    <h3>No orders yet</h3>
                    <p>Orders will appear here once customers start ordering.<br />
                        Use "Add Test Order" to simulate incoming orders.</p>
                </div>
            ) : (
                <div className="orders-table-container">
                    <table className="orders-table">
                        <thead>
                            <tr>
                                <th>Customer</th>
                                <th>Product</th>
                                <th>Quantity</th>
                                <th>Status</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {orders.map(order => (
                                <tr key={order.id} className={order.status === 'done' ? 'done' : ''}>
                                    <td className="customer-name">{order.customer_name}</td>
                                    <td>{order.product_name}</td>
                                    <td>{order.quantity} {order.unit}</td>
                                    <td>
                                        <span className={`status-badge ${order.status}`}>
                                            {order.status === 'done' ? '✓ Done' : '⏳ Pending'}
                                        </span>
                                    </td>
                                    <td className="actions">
                                        <button
                                            className="action-btn complete"
                                            onClick={() => handleMarkDone(order.id)}
                                            disabled={order.status === 'done'}
                                        >
                                            Mark Done
                                        </button>
                                        <button
                                            className="action-btn delete"
                                            onClick={() => handleDelete(order.id)}
                                        >
                                            Delete
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {showModal && (
                <TestOrderModal onClose={() => setShowModal(false)} />
            )}

            {deleteConfirm && (
                <div className="modal-overlay">
                    <div className="confirm-dialog">
                        <h3>Delete Order?</h3>
                        <p>This action cannot be undone.</p>
                        <div className="confirm-actions">
                            <button className="cancel-btn" onClick={cancelDelete}>Cancel</button>
                            <button className="delete-btn" onClick={confirmDelete}>Delete</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
