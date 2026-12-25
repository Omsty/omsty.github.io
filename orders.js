'use strict';

/* global loadDishes, fetchOrders, updateOrder, deleteOrder, showToast */

let dishesById = new Map();
let currentOrders = [];
let editingOrderId = null;
let deletingOrderId = null;

const ORDER_DISH_FIELDS = [
    { field: 'soup_id', label: 'Суп' },
    { field: 'main_course_id', label: 'Основное блюдо' },
    { field: 'salad_id', label: 'Салат/стартер' },
    { field: 'drink_id', label: 'Напиток' },
    { field: 'dessert_id', label: 'Десерт' },
];

function formatDateTime(isoString) {
    if (!isoString) {
        return '—';
    }
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) {
        return isoString;
    }
    const pad = (num) => String(num).padStart(2, '0');
    const day = pad(date.getDate());
    const month = pad(date.getMonth() + 1);
    const year = date.getFullYear();
    const hours = pad(date.getHours());
    const minutes = pad(date.getMinutes());
    return `${day}.${month}.${year} ${hours}:${minutes}`;
}

function formatDeliveryTime(order) {
    if (order.delivery_type === 'by_time' && order.delivery_time) {
        return String(order.delivery_time).slice(0, 5);
    }
    return 'Как можно скорее (с 7:00 до 23:00)';
}

function getOrderDishes(order) {
    const items = [];
    ORDER_DISH_FIELDS.forEach(({ field, label }) => {
        const dishId = order[field];
        if (dishId !== null && dishId !== undefined) {
            const dish = dishesById.get(Number(dishId));
            if (dish) {
                items.push({ label, dish });
            }
        }
    });
    return items;
}

function getOrderTotal(order) {
    return getOrderDishes(order).reduce((sum, item) => sum + Number(item.dish.price), 0);
}

function openModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.classList.remove('hidden');
    }
}

function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.classList.add('hidden');
    }
}

function buildCompositionNodes(container, orderItems) {
    container.innerHTML = '';
    orderItems.forEach(({ label, dish }) => {
        const row = document.createElement('div');
        row.className = 'detail-row';

        const labelSpan = document.createElement('span');
        labelSpan.className = 'detail-label';
        labelSpan.textContent = label;

        const valueSpan = document.createElement('span');
        valueSpan.className = 'detail-value';
        valueSpan.textContent = `${dish.name} (${dish.price}\u20BD)`;

        row.append(labelSpan, valueSpan);
        container.appendChild(row);
    });
}

function openViewModal(order) {
    const body = document.getElementById('view-modal-body');
    body.innerHTML = '';

    const addDetailRow = (label, value) => {
        const row = document.createElement('div');
        row.className = 'detail-row';
        const labelEl = document.createElement('span');
        labelEl.className = 'detail-label';
        labelEl.textContent = label;
        const valueEl = document.createElement('span');
        valueEl.className = 'detail-value';
        valueEl.textContent = value || '—';
        row.append(labelEl, valueEl);
        body.appendChild(row);
    };

    addDetailRow('Дата оформления', formatDateTime(order.created_at));

    const deliveryTitle = document.createElement('p');
    deliveryTitle.className = 'modal-section-title';
    deliveryTitle.textContent = 'Доставка';
    body.appendChild(deliveryTitle);

    addDetailRow('Имя получателя', order.full_name);
    addDetailRow('Адрес доставки', order.delivery_address);
    addDetailRow('Время доставки', formatDeliveryTime(order));
    addDetailRow('Телефон', order.phone);
    addDetailRow('Email', order.email);

    const commentTitle = document.createElement('p');
    commentTitle.className = 'modal-section-title';
    commentTitle.textContent = 'Комментарий';
    body.appendChild(commentTitle);

    const commentText = document.createElement('p');
    commentText.className = 'modal-comment-box';
    commentText.textContent = order.comment || 'Без комментария';
    body.appendChild(commentText);

    const compTitle = document.createElement('p');
    compTitle.className = 'modal-section-title';
    compTitle.textContent = 'Состав заказа';
    body.appendChild(compTitle);

    const compContainer = document.createElement('div');
    const orderItems = getOrderDishes(order);
    buildCompositionNodes(compContainer, orderItems);
    body.appendChild(compContainer);

    const totalEl = document.createElement('p');
    totalEl.className = 'modal-total';
    totalEl.textContent = `Стоимость: ${getOrderTotal(order)}\u20BD`;
    body.appendChild(totalEl);

    openModal('view-modal');
}

function openEditModal(order) {
    editingOrderId = order.id;

    document.getElementById('edit-created-at').textContent = formatDateTime(order.created_at);
    document.getElementById('edit-full-name').value = order.full_name || '';
    document.getElementById('edit-address').value = order.delivery_address || '';
    document.getElementById('edit-phone').value = order.phone || '';
    document.getElementById('edit-email').value = order.email || '';
    document.getElementById('edit-comment').value = order.comment || '';

    const typeNow = document.getElementById('edit-type-now');
    const typeByTime = document.getElementById('edit-type-by-time');
    const timeInput = document.getElementById('edit-time');

    if (order.delivery_type === 'by_time') {
        typeByTime.checked = true;
        timeInput.value = order.delivery_time ? String(order.delivery_time).slice(0, 5) : '';
        timeInput.required = true;
    } else {
        typeNow.checked = true;
        timeInput.value = '';
        timeInput.required = false;
    }

    const compContainer = document.getElementById('edit-composition');
    buildCompositionNodes(compContainer, getOrderDishes(order));

    document.getElementById('edit-total').textContent = `Стоимость: ${getOrderTotal(order)}\u20BD`;

    openModal('edit-modal');
}

function openDeleteModal(order) {
    deletingOrderId = order.id;
    openModal('delete-modal');
}

function renderOrdersTable() {
    const tbody = document.getElementById('orders-tbody');
    const statusEl = document.getElementById('orders-status');
    tbody.innerHTML = '';

    if (currentOrders.length === 0) {
        statusEl.textContent = 'У вас пока нет оформленных заказов.';
        return;
    }

    statusEl.textContent = '';

    const sorted = [...currentOrders].sort(
        (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );

    sorted.forEach((order, index) => {
        const tr = document.createElement('tr');

        const tdNum = document.createElement('td');
        tdNum.textContent = String(index + 1);

        const tdDate = document.createElement('td');
        tdDate.textContent = formatDateTime(order.created_at);

        const orderItems = getOrderDishes(order);
        const tdComposition = document.createElement('td');
        tdComposition.textContent = orderItems.map((item) => item.dish.name).join(', ') || '—';

        const tdCost = document.createElement('td');
        tdCost.textContent = `${getOrderTotal(order)}\u20BD`;

        const tdDelivery = document.createElement('td');
        tdDelivery.textContent = formatDeliveryTime(order);

        const tdActions = document.createElement('td');
        const actionsDiv = document.createElement('div');
        actionsDiv.className = 'action-buttons';

        const viewBtn = document.createElement('button');
        viewBtn.type = 'button';
        viewBtn.className = 'icon-btn';
        viewBtn.title = 'Подробнее';
        viewBtn.setAttribute('aria-label', 'Подробнее');
        viewBtn.innerHTML = '<i class="bi bi-eye"></i>';
        viewBtn.addEventListener('click', () => openViewModal(order));

        const editBtn = document.createElement('button');
        editBtn.type = 'button';
        editBtn.className = 'icon-btn';
        editBtn.title = 'Редактировать';
        editBtn.setAttribute('aria-label', 'Редактировать');
        editBtn.innerHTML = '<i class="bi bi-pencil"></i>';
        editBtn.addEventListener('click', () => openEditModal(order));

        const deleteBtn = document.createElement('button');
        deleteBtn.type = 'button';
        deleteBtn.className = 'icon-btn';
        deleteBtn.title = 'Удалить';
        deleteBtn.setAttribute('aria-label', 'Удалить');
        deleteBtn.innerHTML = '<i class="bi bi-trash"></i>';
        deleteBtn.addEventListener('click', () => openDeleteModal(order));

        actionsDiv.append(viewBtn, editBtn, deleteBtn);
        tdActions.appendChild(actionsDiv);

        tr.append(tdNum, tdDate, tdComposition, tdCost, tdDelivery, tdActions);
        tbody.appendChild(tr);
    });
}

async function loadAndRenderOrders() {
    const statusEl = document.getElementById('orders-status');
    statusEl.textContent = 'Загрузка заказов...';

    try {
        const orders = await fetchOrders();
        currentOrders = Array.isArray(orders) ? orders : [];
        renderOrdersTable();
    } catch (error) {
        currentOrders = [];
        document.getElementById('orders-tbody').innerHTML = '';
        statusEl.textContent = error.message || 'Не удалось загрузить историю заказов.';
        showToast(error.message || 'Ошибка загрузки заказов.', 'error');
    }
}

function setupModalEvents() {
    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
        btn.addEventListener('click', () => {
            closeModal(btn.dataset.closeModal);
        });
    });

    document.querySelectorAll('.modal-overlay').forEach((overlay) => {
        overlay.addEventListener('click', (event) => {
            if (event.target === overlay) {
                overlay.classList.add('hidden');
            }
        });
    });

    const editTypeNow = document.getElementById('edit-type-now');
    const editTypeByTime = document.getElementById('edit-type-by-time');
    const editTime = document.getElementById('edit-time');

    const syncEditTime = () => {
        editTime.required = editTypeByTime.checked;
    };

    editTypeNow.addEventListener('change', syncEditTime);
    editTypeByTime.addEventListener('change', syncEditTime);

    const editForm = document.getElementById('edit-order-form');
    editForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        if (!editingOrderId) {
            return;
        }

        const formData = new FormData(editForm);
        const deliveryType = formData.get('delivery_type');
        const deliveryTime = formData.get('delivery_time');

        const payload = {
            full_name: String(formData.get('full_name') || '').trim(),
            email: String(formData.get('email') || '').trim(),
            phone: String(formData.get('phone') || '').trim(),
            delivery_address: String(formData.get('delivery_address') || '').trim(),
            delivery_type: deliveryType,
            comment: String(formData.get('comment') || '').trim(),
        };

        if (deliveryType === 'by_time' && deliveryTime) {
            payload.delivery_time = deliveryTime;
        }

        try {
            await updateOrder(editingOrderId, payload);
            closeModal('edit-modal');
            showToast('Заказ успешно изменён.', 'success');
            await loadAndRenderOrders();
        } catch (error) {
            showToast(error.message || 'Не удалось изменить заказ.', 'error');
        }
    });

    const confirmDeleteBtn = document.getElementById('confirm-delete-btn');
    confirmDeleteBtn.addEventListener('click', async () => {
        if (!deletingOrderId) {
            return;
        }
        try {
            await deleteOrder(deletingOrderId);
            closeModal('delete-modal');
            showToast('Заказ успешно удалён.', 'success');
            await loadAndRenderOrders();
        } catch (error) {
            showToast(error.message || 'Не удалось удалить заказ.', 'error');
        }
    });
}

async function initOrdersPage() {
    setupModalEvents();
    const dishes = await loadDishes();
    dishesById = new Map(dishes.map((dish) => [Number(dish.id), dish]));
    await loadAndRenderOrders();
}

document.addEventListener('DOMContentLoaded', initOrdersPage);
