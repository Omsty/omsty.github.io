'use strict';

function validateCombo(selection) {
    const hasSoup = Boolean(selection.soup);
    const hasMain = Boolean(selection['main-course']);
    const hasSalad = Boolean(selection.salad);
    const hasDrink = Boolean(selection.drink);
    const hasDessert = Boolean(selection.dessert);

    const hasAny = hasSoup || hasMain || hasSalad || hasDrink || hasDessert;
    if (!hasAny) {
        return {
            valid: false,
            message: 'Ничего не выбрано. Выберите блюда для заказа',
        };
    }

    // 5 допустимых комбо (десерт можно добавить к любому):
    // 1) Суп + Главное + Салат + Напиток
    // 2) Суп + Главное + Напиток
    // 3) Суп + Салат + Напиток
    // 4) Главное + Салат + Напиток
    // 5) Главное + Напиток
    const isValidCombo =
        (hasSoup && hasMain && hasSalad && hasDrink) ||
        (hasSoup && hasMain && hasDrink) ||
        (hasSoup && hasSalad && hasDrink) ||
        (hasMain && hasSalad && hasDrink) ||
        (hasMain && hasDrink);

    if (isValidCombo) {
        return { valid: true, message: '' };
    }

    // Выбраны все необходимые блюда, кроме напитка
    const hasValidBaseWithoutDrink =
        (hasSoup && hasMain && hasSalad) ||
        (hasSoup && hasMain) ||
        (hasSoup && hasSalad) ||
        (hasMain && hasSalad) ||
        hasMain;

    if (hasValidBaseWithoutDrink && !hasDrink) {
        return {
            valid: false,
            message: 'Выберите напиток',
        };
    }

    // Выбран суп, но не выбраны главное блюдо/салат/стартер
    if (hasSoup && !hasMain && !hasSalad) {
        return {
            valid: false,
            message: 'Выберите главное блюдо/салат/стартер',
        };
    }

    // Выбран салат/стартер, но не выбраны суп/главное блюдо
    if (hasSalad && !hasSoup && !hasMain) {
        return {
            valid: false,
            message: 'Выберите суп или главное блюдо',
        };
    }

    // Выбран напиток/десерт без основных позиций
    return {
        valid: false,
        message: 'Выберите главное блюдо',
    };
}
