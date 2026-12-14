'use strict';

/* global
    loadDishes,
    getStoredOrderIds,
    removeSelectedDishId,
    clearStoredOrder,
    validateCombo,
    createOrder,
    showComboNotification,
    showToast
*/

let catalogDishes = [];

const CATEGORY_ORDER = ['soup', 'main-course', 'salad', 'drink', 'dessert'];

const EMPTY_CATEGORY_TEXT = {
    soup: 'Не выбран',
    'main-course': 'Не выбрано',
    salad: 'Не выбран',
    drink: 'Не выбран',
    dessert: 'Не выбран',
};

function findDishById(id) {
    if (id === null || id === undefined) {
        return null;
    }
    return catalogDishes.find((dish) => Number(dish.id) === Number(id)) || null;
}

function createOrderDishCard(dish) {
    const card = document.createElement('div');
    card.className = 'dish-card';
    card.dataset.dish = dish.keyword;

    const img = document.createElement('img');
    img.src = dish.image;
    img.alt = dish.name;

    const price = document.createElement('p');
    price.className = 'dish-price';
    price.textContent = `${dish.price}\u20BD`;

    const name = document.createElement('p');
    name.className = 'dish-name';
    name.textContent = dish.name;

    const weight = document.createElement('p');
    weight.className = 'dish-weight';
    weight.textContent = dish.count;

    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'dish-btn';
    removeBtn.textContent = 'Удалить';

    removeBtn.addEventListener('click', () => {
        removeSelectedDishId(dish.category);
        renderOrderPage();
    });

    card.append(img, price, name, weight, removeBtn);
    return card;
}

function renderOrderPage() {
    const grid = document.getElementById('order-dishes-grid');
    const emptyMsg = document.getElementById('empty-order-message');
    const summaryEmpty = document.getElementById('summary-empty');
    const summaryCategories = document.getElementById('summary-categories');
    const summaryTotal = document.getElementById('summary-total');

    const selection = getStoredOrderIds();
    grid.innerHTML = '';

    let selectedCount = 0;
    let totalPrice = 0;

    CATEGORY_ORDER.forEach((category) => {
        const dish = findDishById(selection[category]);
        const summaryEl = document.getElementById(`summary-${category}`);

        if (dish) {
            selectedCount += 1;
            totalPrice += Number(dish.price);
            grid.appendChild(createOrderDishCard(dish));
            if (summaryEl) {
                summaryEl.textContent = `${dish.name} ${dish.price}\u20BD`;
            }
        } else if (summaryEl) {
            summaryEl.textContent = EMPTY_CATEGORY_TEXT[category];
        }
    });

    if (selectedCount === 0) {
        emptyMsg.classList.remove('hidden');
        summaryEmpty.classList.remove('hidden');
        summaryCategories.classList.add('hidden');
    } else {
        emptyMsg.classList.add('hidden');
        summaryEmpty.classList.add('hidden');
        summaryCategories.classList.remove('hidden');
        summaryTotal.textContent = `${totalPrice}\u20BD`;
    }
}

function isTimeEarlierThanNow(timeStr) {
    const [hours, minutes] = timeStr.split(':').map(Number);
    const now = new Date();
    const selectedMinutes = hours * 60 + minutes;
    const currentMinutes = now.getHours() * 60 + now.getMinutes();
    return selectedMinutes < currentMinutes;
}

function setupDeliveryTimeBehavior() {
    const radioNow = document.getElementById('delivery_now');
    const radioByTime = document.getElementById('delivery_by_time');
    const timeInput = document.getElementById('delivery_time');

    const syncTimeRequired = () => {
        timeInput.required = radioByTime.checked;
    };

    radioNow.addEventListener('change', syncTimeRequired);
    radioByTime.addEventListener('change', syncTimeRequired);
}

function setupOrderFormSubmit() {
    const form = document.getElementById('order-form');

    form.addEventListener('submit', async (event) => {
        event.preventDefault();

        const selection = getStoredOrderIds();
        const comboCheck = validateCombo(selection);
        if (!comboCheck.valid) {
            showComboNotification(comboCheck.message);
            return;
        }

        const formData = new FormData(form);
        const deliveryType = formData.get('delivery_type');
        const deliveryTime = formData.get('delivery_time');

        if (deliveryType === 'by_time') {
            if (!deliveryTime) {
                showToast('Укажите время доставки.', 'error');
                return;
            }
            if (isTimeEarlierThanNow(deliveryTime)) {
                showToast('Время доставки не может быть раньше текущего времени.', 'error');
                return;
            }
        }

        const payload = {
            full_name: String(formData.get('full_name') || '').trim(),
            email: String(formData.get('email') || '').trim(),
            subscribe: formData.get('subscribe') ? 1 : 0,
            phone: String(formData.get('phone') || '').trim(),
            delivery_address: String(formData.get('delivery_address') || '').trim(),
            delivery_type: deliveryType,
            comment: String(formData.get('comment') || '').trim(),
        };

        if (deliveryType === 'by_time' && deliveryTime) {
            payload.delivery_time = deliveryTime;
        }
        if (selection.soup) {
            payload.soup_id = Number(selection.soup);
        }
        if (selection['main-course']) {
            payload.main_course_id = Number(selection['main-course']);
        }
        if (selection.salad) {
            payload.salad_id = Number(selection.salad);
        }
        if (selection.drink) {
            payload.drink_id = Number(selection.drink);
        }
        if (selection.dessert) {
            payload.dessert_id = Number(selection.dessert);
        }

        try {
            await createOrder(payload);
            clearStoredOrder();
            form.reset();
            renderOrderPage();
            showToast('Заказ успешно оформлен!', 'success');
        } catch (error) {
            showToast(error.message || 'Не удалось оформить заказ.', 'error');
        }
    });
}

async function initOrderPage() {
    setupDeliveryTimeBehavior();
    setupOrderFormSubmit();
    catalogDishes = await loadDishes();
    renderOrderPage();
}

document.addEventListener('DOMContentLoaded', initOrderPage);
