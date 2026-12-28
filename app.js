const API_BASE = "https://www.thecocktaildb.com/api/json/v1/1";

const drinkList = document.querySelector("#drinkList");
const searchForm = document.querySelector("#searchForm");
const searchInput = document.querySelector("#searchInput");
const resultsHeading = document.querySelector("#resultsHeading");
const resultsCount = document.querySelector("#resultsCount");
const groupList = document.querySelector("#groupList");
const groupCount = document.querySelector("#groupCount");
const detailsModal = document.querySelector("#detailsModal");
const modalBody = document.querySelector("#modalBody");
const closeModalButton = document.querySelector("#closeModal");

let selectedDrinks = [];

// First load: show 10 drinks.
async function loadDefaultDrinks() {
  showLoading();
  try {
    // The random endpoint returns one complete drink. Fetch 10 random drinks.
    const requests = Array.from({ length: 10 }, () =>
      fetch(`${API_BASE}/random.php`).then((response) => {
        if (!response.ok) throw new Error("Could not load drinks");
        return response.json();
      })
    );

    const results = await Promise.all(requests);
    const uniqueDrinks = new Map();

    results.forEach((result) => {
      const drink = result.drinks && result.drinks[0];
      if (drink) uniqueDrinks.set(drink.idDrink, drink);
    });

    const drinks = Array.from(uniqueDrinks.values());
    resultsHeading.innerText = "Popular Drinks";
    renderDrinks(drinks);
  } catch (error) {
    showMessage("Could not load drinks. Please check your internet connection and try again.");
  }
}

// Search drinks by name.
async function searchDrinks(searchTerm) {
  const term = searchTerm.trim();

  if (!term) {
    loadDefaultDrinks();
    return;
  }

  showLoading();
  resultsHeading.innerText = `Search results for "${term}"`;

  try {
    const response = await fetch(`${API_BASE}/search.php?s=${encodeURIComponent(term)}`);
    if (!response.ok) throw new Error("Search failed");

    const data = await response.json();
    renderDrinks(data.drinks || []);
  } catch (error) {
    showMessage("Search failed. Please try again.");
  }
}

// Display drink cards.
function renderDrinks(drinks) {
  drinkList.innerHTML = "";
  resultsCount.innerText = `${drinks.length} drink(s) found`;

  if (drinks.length === 0) {
    showMessage("No drinks found. Try another search.");
    return;
  }

  drinks.forEach((drink) => {
    const card = document.createElement("article");
    card.className = "drink-card";

    const shortInstructions = getShortInstructions(drink.strInstructions);

    card.innerHTML = `
      <img class="drink-image" src="${escapeHTML(drink.strDrinkThumb || "")}" alt="${escapeHTML(drink.strDrink)}">
      <div class="drink-info">
        <h3>${escapeHTML(drink.strDrink)}</h3>
        <p class="category">${escapeHTML(drink.strCategory || "Category not available")}</p>
        <p class="instructions">${escapeHTML(shortInstructions)}</p>
        <div class="card-actions">
          <button class="add-button" data-add-id="${drink.idDrink}">Add to group</button>
          <button class="details-button" data-details-id="${drink.idDrink}">Details</button>
        </div>
      </div>
    `;

    drinkList.appendChild(card);
  });
}

function getShortInstructions(instructions) {
  if (!instructions) return "No instructions available";
  const cleanText = instructions.trim();
  return cleanText.length > 15 ? `${cleanText.slice(0, 15)}...` : cleanText;
}

function showLoading() {
  drinkList.innerHTML = '<p class="message">Loading drinks...</p>';
  resultsCount.innerText = "";
}

function showMessage(message) {
  drinkList.innerHTML = `<p class="message">${escapeHTML(message)}</p>`;
  resultsCount.innerText = "";
}

// Add a drink to the group. A drink cannot be added twice.
function addToGroup(drinkId) {
  const drink = currentDrinks.find((item) => item.idDrink === drinkId);

  if (!drink) return;

  if (selectedDrinks.some((item) => item.idDrink === drinkId)) {
    alert("This drink is already in your group.");
    return;
  }

  if (selectedDrinks.length >= 7) {
    alert("You cannot add more than 7 drinks to a group!");
    return;
  }

  selectedDrinks.push(drink);
  renderGroup();
}

function renderGroup() {
  groupCount.innerText = `${selectedDrinks.length} / 7`;
  groupList.innerHTML = "";

  if (selectedDrinks.length === 0) {
    groupList.innerHTML = '<p class="empty-group">No drinks added yet.</p>';
    return;
  }

  selectedDrinks.forEach((drink, index) => {
    const item = document.createElement("div");
    item.className = "group-item";
    item.innerHTML = `
      <span class="group-number">${index + 1}</span>
      <span class="group-drink-name">${escapeHTML(drink.strDrink)}</span>
      <button class="remove-button" data-remove-id="${drink.idDrink}" aria-label="Remove ${escapeHTML(drink.strDrink)}">×</button>
    `;
    groupList.appendChild(item);
  });
}

// Fetch full drink details by ID and show at least 5 fields in a modal.
async function showDrinkDetails(drinkId) {
  modalBody.innerHTML = '<p class="message">Loading details...</p>';
  openModal();

  try {
    const response = await fetch(`${API_BASE}/lookup.php?i=${encodeURIComponent(drinkId)}`);
    if (!response.ok) throw new Error("Could not load details");

    const data = await response.json();
    const drink = data.drinks && data.drinks[0];

    if (!drink) {
      modalBody.innerHTML = "<p>Drink details not found.</p>";
      return;
    }

    const ingredients = [];
    for (let i = 1; i <= 15; i++) {
      const ingredient = drink[`strIngredient${i}`];
      const measure = drink[`strMeasure${i}`];
      if (ingredient && ingredient.trim()) {
        ingredients.push(`${measure ? measure.trim() + " " : ""}${ingredient.trim()}`);
      }
    }

    modalBody.innerHTML = `
      <img class="modal-image" src="${escapeHTML(drink.strDrinkThumb || "")}" alt="${escapeHTML(drink.strDrink)}">
      <h2 id="modalTitle">${escapeHTML(drink.strDrink)}</h2>
      <div class="detail-list">
        <p><strong>Category:</strong> ${escapeHTML(drink.strCategory || "N/A")}</p>
        <p><strong>Type:</strong> ${escapeHTML(drink.strAlcoholic || "N/A")}</p>
        <p><strong>Glass:</strong> ${escapeHTML(drink.strGlass || "N/A")}</p>
        <p><strong>Ingredients:</strong> ${escapeHTML(ingredients.join(", ") || "N/A")}</p>
        <p><strong>Instructions:</strong> ${escapeHTML(drink.strInstructions || "N/A")}</p>
        <p><strong>Drink ID:</strong> ${escapeHTML(drink.idDrink || "N/A")}</p>
      </div>
    `;
  } catch (error) {
    modalBody.innerHTML = '<p class="message">Could not load drink details. Please try again.</p>';
  }
}

function openModal() {
  detailsModal.classList.remove("hidden");
  document.body.classList.add("modal-open");
}

function closeModal() {
  detailsModal.classList.add("hidden");
  document.body.classList.remove("modal-open");
}

// Basic HTML escaping for text inserted into template strings.
function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, (character) => {
    const map = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    };
    return map[character];
  });
}

// Keep the latest displayed drinks so Add to group can find them.
let currentDrinks = [];

// Wrap renderDrinks so the current result list is stored.
const originalRenderDrinks = renderDrinks;
renderDrinks = function (drinks) {
  currentDrinks = drinks;
  originalRenderDrinks(drinks);
};

// Search form event.
searchForm.addEventListener("submit", (event) => {
  event.preventDefault();
  searchDrinks(searchInput.value);
});

// Event delegation for Add to group and Details buttons.
drinkList.addEventListener("click", (event) => {
  const addButton = event.target.closest("[data-add-id]");
  const detailsButton = event.target.closest("[data-details-id]");

  if (addButton) {
    addToGroup(addButton.dataset.addId);
  }

  if (detailsButton) {
    showDrinkDetails(detailsButton.dataset.detailsId);
  }
});

// Event delegation for removing a selected drink.
groupList.addEventListener("click", (event) => {
  const removeButton = event.target.closest("[data-remove-id]");
  if (!removeButton) return;

  selectedDrinks = selectedDrinks.filter(
    (drink) => drink.idDrink !== removeButton.dataset.removeId
  );
  renderGroup();
});

// Modal close events.
closeModalButton.addEventListener("click", closeModal);

detailsModal.addEventListener("click", (event) => {
  if (event.target.dataset.closeModal === "true") {
    closeModal();
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !detailsModal.classList.contains("hidden")) {
    closeModal();
  }
});

// Start the application.
loadDefaultDrinks();
