(function () {
    let instanceCounter = 0;

    const CHEVRON_SVG =
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<path d="m6 9 6 6 6-6"/>' +
        '</svg>';

    const CLEAR_SVG =
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>' +
        '</svg>';

    function normalizarTexto(texto) {
        return (texto || '')
            .toString()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLowerCase()
            .trim();
    }

    function initSearchableSelect(select) {
        if (!select || select.dataset.searchableReady === 'true') return;
        select.dataset.searchableReady = 'true';

        const placeholder = select.getAttribute('data-placeholder') || 'Escribí para buscar o elegí una opción...';
        const emptyText = select.getAttribute('data-empty-text') || 'No se encontraron resultados.';
        const invalidText = select.getAttribute('data-invalid-text') || 'Seleccioná una opción de la lista.';
        const isRequired = select.hasAttribute('required');
        const uid = 'ss_' + (++instanceCounter);

        const optionsData = Array.from(select.options)
            .filter(function (opt) { return opt.value !== ''; })
            .map(function (opt) {
                const label = opt.textContent.replace(/\s+/g, ' ').trim();
                const normalized = normalizarTexto(label);
                return {
                    value: opt.value,
                    label: label,
                    normalized: normalized,
                    words: normalized.split(/[^a-z0-9]+/).filter(Boolean)
                };
            });

        const wrapper = document.createElement('div');
        wrapper.className = 'searchable-select-wrapper';

        select.parentNode.insertBefore(wrapper, select);
        wrapper.appendChild(select);
        select.classList.add('searchable-select-native');
        select.tabIndex = -1;
        if (isRequired) {
            select.removeAttribute('required');
        }

        const control = document.createElement('div');
        control.className = 'searchable-select-control';

        const input = document.createElement('input');
        input.type = 'text';
        input.className = 'searchable-select-input';
        input.placeholder = placeholder;
        input.autocomplete = 'off';
        input.setAttribute('role', 'combobox');
        input.setAttribute('aria-autocomplete', 'list');
        input.setAttribute('aria-expanded', 'false');
        if (isRequired) {
            input.required = true;
        }
        if (select.id) {
            input.id = select.id + '_buscador';
            const label = document.querySelector('label[for="' + select.id + '"]');
            if (label) {
                label.setAttribute('for', input.id);
            }
        }
        const menuId = (select.id ? select.id : uid) + '_lista';
        input.setAttribute('aria-controls', menuId);

        const actions = document.createElement('div');
        actions.className = 'searchable-select-actions';

        const clearBtn = document.createElement('button');
        clearBtn.type = 'button';
        clearBtn.className = 'searchable-select-clear';
        clearBtn.setAttribute('aria-label', 'Limpiar búsqueda');
        clearBtn.title = 'Limpiar';
        clearBtn.innerHTML = CLEAR_SVG;
        clearBtn.hidden = true;

        const toggleBtn = document.createElement('button');
        toggleBtn.type = 'button';
        toggleBtn.className = 'searchable-select-toggle';
        toggleBtn.setAttribute('aria-label', 'Mostrar lista');
        toggleBtn.setAttribute('aria-expanded', 'false');
        toggleBtn.title = 'Ver lista completa';
        toggleBtn.innerHTML = CHEVRON_SVG;

        actions.appendChild(clearBtn);
        actions.appendChild(toggleBtn);
        control.appendChild(input);
        control.appendChild(actions);

        const menu = document.createElement('ul');
        menu.className = 'searchable-select-menu';
        menu.setAttribute('role', 'listbox');
        menu.id = menuId;

        wrapper.appendChild(control);
        wrapper.appendChild(menu);

        let isOpen = false;
        let filteredItems = optionsData.slice();
        let activeIndex = -1;

        function updateClearVisibility() {
            clearBtn.hidden = input.value.length === 0;
        }

        function syncValidity() {
            if (!isRequired) return;
            if (select.value) {
                input.setCustomValidity('');
            } else if (input.value.trim().length > 0) {
                input.setCustomValidity(invalidText);
            } else {
                input.setCustomValidity('');
            }
        }

        function setSelectedOption(item) {
            if (!item) {
                select.value = '';
                input.value = '';
            } else {
                select.value = item.value;
                input.value = item.label;
            }
            updateClearVisibility();
            syncValidity();
            select.dispatchEvent(new Event('change', { bubbles: true }));
        }

        function renderMenu(items) {
            filteredItems = items;
            menu.innerHTML = '';
            activeIndex = -1;

            if (items.length === 0) {
                const emptyLi = document.createElement('li');
                emptyLi.className = 'searchable-select-empty';
                emptyLi.textContent = emptyText;
                menu.appendChild(emptyLi);
                return;
            }

            items.forEach(function (item, idx) {
                const li = document.createElement('li');
                li.className = 'searchable-select-option';
                li.setAttribute('role', 'option');
                li.textContent = item.label;

                const isSelected = select.value === item.value;
                if (isSelected) {
                    li.classList.add('selected');
                    li.setAttribute('aria-selected', 'true');
                    activeIndex = idx;
                } else {
                    li.setAttribute('aria-selected', 'false');
                }

                li.addEventListener('mousedown', function (e) {
                    e.preventDefault();
                    setSelectedOption(item);
                    closeMenu();
                });

                menu.appendChild(li);
            });
        }

        function filterOptions(query) {
            const normalizedQuery = normalizarTexto(query);
            const tokens = normalizedQuery.split(/[^a-z0-9]+/).filter(Boolean);
            if (tokens.length === 0) {
                return optionsData.slice();
            }
            return optionsData
                .filter(function (item) {
                    return tokens.every(function (token) {
                        return item.words.some(function (word) {
                            return word.indexOf(token) === 0;
                        });
                    });
                })
                .sort(function (a, b) {
                    const aStarts = a.normalized.indexOf(normalizedQuery) === 0 ? 0 : 1;
                    const bStarts = b.normalized.indexOf(normalizedQuery) === 0 ? 0 : 1;
                    return aStarts - bStarts;
                });
        }

        function openMenu(showAll) {
            const items = showAll ? optionsData.slice() : filterOptions(input.value);
            renderMenu(items);
            isOpen = true;
            menu.classList.add('open');
            input.setAttribute('aria-expanded', 'true');
            toggleBtn.setAttribute('aria-expanded', 'true');

            const selectedEl = menu.querySelector('.searchable-select-option.selected');
            if (selectedEl) {
                selectedEl.scrollIntoView({ block: 'nearest' });
            }
        }

        function closeMenu() {
            isOpen = false;
            menu.classList.remove('open');
            input.setAttribute('aria-expanded', 'false');
            toggleBtn.setAttribute('aria-expanded', 'false');
        }

        function updateActiveItem(nextIndex) {
            const optionEls = menu.querySelectorAll('.searchable-select-option');
            if (optionEls.length === 0) return;

            if (activeIndex >= 0 && optionEls[activeIndex]) {
                optionEls[activeIndex].classList.remove('active');
            }
            activeIndex = (nextIndex + optionEls.length) % optionEls.length;
            optionEls[activeIndex].classList.add('active');
            optionEls[activeIndex].scrollIntoView({ block: 'nearest' });
        }

        // Inicializar valor si el select ya trae uno seleccionado
        if (select.value) {
            const initial = optionsData.find(function (item) { return item.value === select.value; });
            if (initial) {
                input.value = initial.label;
                updateClearVisibility();
            }
        }

        let selectAllOnMouseUp = false;

        input.addEventListener('focus', function () {
            openMenu(Boolean(select.value));
            if (input.value) {
                input.select();
                selectAllOnMouseUp = true;
            }
        });

        input.addEventListener('mouseup', function (e) {
            if (selectAllOnMouseUp) {
                e.preventDefault();
                selectAllOnMouseUp = false;
            }
        });

        input.addEventListener('blur', function () {
            selectAllOnMouseUp = false;
        });

        input.addEventListener('click', function () {
            if (!isOpen) {
                openMenu(Boolean(select.value));
            }
        });

        input.addEventListener('input', function () {
            const selected = optionsData.find(function (item) { return item.value === select.value; });
            if (!selected || input.value !== selected.label) {
                select.value = '';
            }
            updateClearVisibility();
            syncValidity();
            openMenu(false);
        });

        input.addEventListener('keydown', function (e) {
            if (e.key === 'ArrowDown') {
                e.preventDefault();
                if (!isOpen) {
                    openMenu(false);
                } else {
                    updateActiveItem(activeIndex + 1);
                }
            } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                if (!isOpen) {
                    openMenu(false);
                } else {
                    updateActiveItem(activeIndex - 1);
                }
            } else if (e.key === 'Enter') {
                if (isOpen && filteredItems.length > 0) {
                    e.preventDefault();
                    const chosenIndex = activeIndex >= 0 ? activeIndex : 0;
                    setSelectedOption(filteredItems[chosenIndex]);
                    closeMenu();
                }
            } else if (e.key === 'Escape') {
                if (isOpen) {
                    e.preventDefault();
                    closeMenu();
                }
            }
        });

        clearBtn.addEventListener('click', function () {
            setSelectedOption(null);
            input.focus();
            openMenu(true);
        });

        toggleBtn.addEventListener('mousedown', function (e) {
            e.preventDefault();
        });

        toggleBtn.addEventListener('click', function () {
            if (isOpen) {
                closeMenu();
            } else {
                input.focus();
                openMenu(Boolean(select.value));
            }
        });

        document.addEventListener('click', function (e) {
            if (!wrapper.contains(e.target)) {
                closeMenu();
            }
        });
    }

    window.initSearchableSelect = initSearchableSelect;

    document.addEventListener('DOMContentLoaded', function () {
        document.querySelectorAll('select[data-searchable="true"]').forEach(initSearchableSelect);
    });
})();
