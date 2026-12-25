'use strict';

const ORDER_STORAGE_KEY = 'food_construct_selected_dishes';

const EMPTY_SELECTION = {
    soup: null,
    'main-course': null,
    salad: null,
    drink: null,
    dessert: null,
};

function getStoredOrderIds() {
    try {
        const raw = localStorage.getItem(ORDER_STORAGE_KEY);
        if (!raw) {
            return { ...EMPTY_SELECTION };
        }
        const parsed = JSON.parse(raw);
        return {
            soup: parsed.soup ?? null,
            'main-course': parsed['main-course'] ?? null,
            salad: parsed.salad ?? null,
            drink: parsed.drink ?? null,
            dessert: parsed.dessert ?? null,
        };
    } catch {
        return { ...EMPTY_SELECTION };
    }
}

function saveOrderIds(selection) {
    localStorage.setItem(ORDER_STORAGE_KEY, JSON.stringify(selection));
}

function setSelectedDishId(category, dishId) {
    const current = getStoredOrderIds();
    current[category] = dishId;
    saveOrderIds(current);
    return current;
}

function removeSelectedDishId(category) {
    const current = getStoredOrderIds();
    current[category] = null;
    saveOrderIds(current);
    return current;
}

function clearStoredOrder() {
    localStorage.removeItem(ORDER_STORAGE_KEY);
}
