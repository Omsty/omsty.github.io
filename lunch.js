'use strict';

/* global loadDishes, getStoredOrderIds, setSelectedDishId, validateCombo, showComboNotification */

let allDishes = [];
const activeFilters = {
    soup: null,
    'main-course': null,
    salad: null,
    drink: null,
    dessert: null,
};

function createDishCard(dish, isSelected) {
    const card = document.createElement('div');
    card.className = isSelected ? 'dish-card selected' : 'dish-card';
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

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'dish-btn';
    button.textContent = isSelected ? 'Выбрано' : 'Добавить';

    card.append(img, price, name, weight, button);

    card.addEventListener('click', () => {
        setSelectedDishId(dish.category, dish.id);
        renderCategory(dish.category);
        updateCheckoutPanel();
    });

    return card;
}

function renderCategory(category) {
    const section = document.querySelector(`.category-section[data-category="${category}"]`);
    if (!section) {
        return;
    }

    const grid = section.querySelector('.dishes-grid');
    grid.innerHTML = '';

    const selectedIds = getStoredOrderIds();
    const selectedId = selectedIds[category];
    const kindFilter = activeFilters[category];

    const filtered = allDishes
        .filter((dish) => dish.category === category)
        .filter((dish) => !kindFilter || dish.kind === kindFilter)
        .sort((a, b) => a.name.localeCompare(b.name, 'ru'));

    filtered.forEach((dish) => {
        const isSelected = Number(selectedId) === Number(dish.id);
        grid.appendChild(createDishCard(dish, isSelected));
    });
}

function renderAllCategories() {
    Object.keys(activeFilters).forEach((category) => {
        renderCategory(category);
    });
}

function updateCheckoutPanel() {
    const panel = document.getElementById('checkout-panel');
    const totalEl = document.getElementById('checkout-total-price');
    const hintEl = document.getElementById('checkout-hint');
    const linkEl = document.getElementById('checkout-link');

    const selection = getStoredOrderIds();
    const selectedDishObjects = Object.values(selection)
        .filter((id) => id !== null)
        .map((id) => allDishes.find((dish) => Number(dish.id) === Number(id)))
        .filter(Boolean);

    if (selectedDishObjects.length === 0) {
        panel.classList.add('hidden');
        return;
    }

    panel.classList.remove('hidden');

    const totalPrice = selectedDishObjects.reduce((sum, dish) => sum + Number(dish.price), 0);
    totalEl.textContent = String(totalPrice);

    const comboResult = validateCombo(selection);
    if (comboResult.valid) {
        linkEl.classList.remove('disabled');
        linkEl.setAttribute('aria-disabled', 'false');
        hintEl.textContent = 'Комбо собрано — можно переходить к оформлению заказа.';
    } else {
        linkEl.classList.add('disabled');
        linkEl.setAttribute('aria-disabled', 'true');
        hintEl.textContent = comboResult.message;
    }
}

function setupFilters() {
    const sections = document.querySelectorAll('.category-section');
    sections.forEach((section) => {
        const { category } = section.dataset;
        const buttons = section.querySelectorAll('.filter-btn');

        buttons.forEach((btn) => {
            btn.addEventListener('click', () => {
                const { kind } = btn.dataset;
                const isAlreadyActive = btn.classList.contains('active');

                buttons.forEach((other) => other.classList.remove('active'));

                if (isAlreadyActive) {
                    activeFilters[category] = null;
                } else {
                    btn.classList.add('active');
                    activeFilters[category] = kind;
                }

                renderCategory(category);
            });
        });
    });
}

function setupCheckoutLinkGuard() {
    const linkEl = document.getElementById('checkout-link');
    linkEl.addEventListener('click', (event) => {
        const selection = getStoredOrderIds();
        const result = validateCombo(selection);
        if (!result.valid) {
            event.preventDefault();
            showComboNotification(result.message);
        }
    });
}

async function initLunchPage() {
    setupFilters();
    setupCheckoutLinkGuard();
    allDishes = await loadDishes();
    renderAllCategories();
    updateCheckoutPanel();
}

document.addEventListener('DOMContentLoaded', initLunchPage);
