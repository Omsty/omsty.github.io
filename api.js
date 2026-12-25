'use strict';



function normalizeCategory(category) {
    if (category === 'main_course') {
        return 'main-course';
    }
    return category;
}

function normalizeImageUrl(imagePath, fromServer) {
    if (!imagePath) {
        return '';
    }
    if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
        return imagePath;
    }
    if (fromServer) {
        const cleanPath = imagePath.startsWith('/') ? imagePath.slice(1) : imagePath;
        return `${API_URL}/labs/api/${cleanPath}?api_key=${encodeURIComponent(API_KEY)}`;
    }
    return imagePath;
}

function normalizeDish(dish, fromServer) {
    return {
        ...dish,
        category: normalizeCategory(dish.category),
        image: normalizeImageUrl(dish.image, fromServer),
    };
}

async function loadDishes() {
    if (API_KEY) {
        try {
            const url = `${API_URL}/labs/api/dishes/default?api_key=${encodeURIComponent(API_KEY)}`;
            const response = await fetch(url);
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }
            const data = await response.json();
            if (Array.isArray(data) && data.length > 0) {
                return data.map((dish) => normalizeDish(dish, true));
            }
            if (data && data.error) {
                throw new Error(data.error);
            }
        } catch (error) {
            console.warn('Не удалось загрузить блюда с сервера, используется локальный каталог:', error.message);
        }
    }
    return DEFAULT_DISHES.map((dish) => normalizeDish(dish, false));
}

async function fetchOrders() {
    const url = `${API_URL}/labs/api/orders?api_key=${encodeURIComponent(API_KEY)}`;
    const response = await fetch(url);
    const data = await response.json();
    if (!response.ok || (data && data.error)) {
        throw new Error((data && data.error) || `Ошибка загрузки заказов (HTTP ${response.status})`);
    }
    return data;
}

async function createOrder(orderPayload) {
    const url = `${API_URL}/labs/api/orders?api_key=${encodeURIComponent(API_KEY)}`;
    const response = await fetch(url, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(orderPayload),
    });
    const data = await response.json();
    if (!response.ok || (data && data.error)) {
        throw new Error((data && data.error) || `Ошибка оформления заказа (HTTP ${response.status})`);
    }
    return data;
}

async function updateOrder(orderId, orderPayload) {
    const url = `${API_URL}/labs/api/orders/${orderId}?api_key=${encodeURIComponent(API_KEY)}`;
    const response = await fetch(url, {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(orderPayload),
    });
    const data = await response.json();
    if (!response.ok || (data && data.error)) {
        throw new Error((data && data.error) || `Ошибка обновления заказа (HTTP ${response.status})`);
    }
    return data;
}

async function deleteOrder(orderId) {
    const url = `${API_URL}/labs/api/orders/${orderId}?api_key=${encodeURIComponent(API_KEY)}`;
    const response = await fetch(url, {
        method: 'DELETE',
    });
    const data = await response.json();
    if (!response.ok || (data && data.error)) {
        throw new Error((data && data.error) || `Ошибка удаления заказа (HTTP ${response.status})`);
    }
    return data;
}
