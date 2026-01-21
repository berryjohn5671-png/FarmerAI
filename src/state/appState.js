// In-memory state management with LocalStorage persistence
const STORAGE_KEY = 'farmsales_v1_state';

// Load initial state
const loadState = () => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : { campaigns: [], orders: [] };
  } catch (e) {
    console.error('Failed to load state:', e);
    return { campaigns: [], orders: [] };
  }
};

let appState = loadState();

let subscribers = [];

// Subscribe to state changes
export function subscribe(callback) {
  subscribers.push(callback);
  return () => {
    subscribers = subscribers.filter(cb => cb !== callback);
  };
}

// Notify all subscribers and persist state
function notifySubscribers() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(appState));
  } catch (e) {
    console.error('Failed to save state:', e);
  }
  subscribers.forEach(callback => callback(getState()));
}

// Get current state
export function getState() {
  return { ...appState };
}

// Generate unique ID
function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

// Campaign functions
export function addCampaign(campaignData) {
  const campaign = {
    id: generateId(),
    product_name: campaignData.product_name || '',
    price: campaignData.price || null,
    unit: campaignData.unit || '',
    available_quantity: campaignData.available_quantity || null,
    order_deadline: campaignData.order_deadline || null,
    additional_info: campaignData.additional_info || '',
    marketing_message: campaignData.marketing_message || '',
    poster_url: campaignData.poster_url || null,
    status: 'draft'
  };
  appState.campaigns = [...appState.campaigns, campaign];
  notifySubscribers();
  return campaign;
}

export function updateCampaign(id, updates) {
  appState.campaigns = appState.campaigns.map(c =>
    c.id === id ? { ...c, ...updates } : c
  );
  notifySubscribers();
  return appState.campaigns.find(c => c.id === id);
}

export function confirmCampaign(id) {
  return updateCampaign(id, { status: 'confirmed' });
}

export function getCampaign(id) {
  return appState.campaigns.find(c => c.id === id);
}

export function getConfirmedCampaigns() {
  return appState.campaigns.filter(c => c.status === 'confirmed');
}

export function getAllCampaigns() {
  return appState.campaigns.filter(c => c.status !== 'draft');
}

export function endCampaign(id) {
  appState.campaigns = appState.campaigns.map(c =>
    c.id === id ? { ...c, status: 'ended' } : c
  );
  notifySubscribers();
}

// Order functions
export function getRemainingQuantity(campaignId) {
  const campaign = appState.campaigns.find(c => c.id === campaignId);
  if (!campaign) return 0;

  const campaignOrders = appState.orders.filter(o => o.campaign_id === campaignId);
  const totalSold = campaignOrders.reduce((sum, order) => sum + (parseFloat(order.quantity) || 0), 0);

  const total = parseFloat(campaign.available_quantity) || 0;
  // Use a small epsilon for floating point math if needed, but 2 decimals usually fine
  // Return formatted float for precision or just number
  return total - totalSold;
}

export function addOrder(orderData) {
  const remaining = getRemainingQuantity(orderData.campaign_id);
  const orderQty = parseFloat(orderData.quantity);

  if (orderQty > remaining) {
    throw new Error(`Insufficient stock. Only ${remaining} ${orderData.unit || ''} remaining.`);
  }

  const order = {
    id: generateId(),
    campaign_id: orderData.campaign_id,
    customer_name: orderData.customer_name,
    quantity: orderQty,
    unit: orderData.unit || '',
    status: 'pending'
  };
  appState.orders = [...appState.orders, order];

  // Check if we need to end the campaign
  const newRemaining = remaining - orderQty;
  if (newRemaining <= 0) {
    // Auto-end campaign
    endCampaign(orderData.campaign_id);
  } else {
    notifySubscribers();
  }

  return order;
}

export function updateOrderStatus(id, status) {
  appState.orders = appState.orders.map(o =>
    o.id === id ? { ...o, status } : o
  );
  notifySubscribers();
}

export function deleteOrder(id) {
  appState.orders = appState.orders.filter(o => o.id !== id);
  notifySubscribers();
}

export function getOrdersForCampaign(campaignId) {
  return appState.orders.filter(o => o.campaign_id === campaignId);
}

export function getAllOrders() {
  return appState.orders;
}

// Get order with campaign info
export function getOrdersWithCampaignInfo() {
  return appState.orders.map(order => {
    const campaign = appState.campaigns.find(c => c.id === order.campaign_id);
    return {
      ...order,
      product_name: campaign ? campaign.product_name : 'Unknown Product'
    };
  });
}
