
// Get HTML elements
const form = document.getElementById("form");
const list = document.getElementById("list");

let transactions = JSON.parse(
    localStorage.getItem("transactions")
) || [];

// Set today's date
const today = new Date();
document.getElementById("date").value =
    `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,"0")}-${String(today.getDate()).padStart(2,"0")}`;

// Save data
const saveData = () => {
    localStorage.setItem("transactions", JSON.stringify(transactions));
};

// Calculate summary
const updateSummary = () => {

    const income = transactions
        .filter(item => item.type === "income")
        .reduce((sum, item) => sum + item.amount, 0);

    const expense = transactions
        .filter(item => item.type === "expense")
        .reduce((sum, item) => sum + item.amount, 0);

    const balance = income - expense;

    document.getElementById("income").innerText = `₹${income.toFixed(2)}`;
    document.getElementById("expense").innerText = `₹${expense.toFixed(2)}`;
    document.getElementById("balance").innerText = `₹${balance.toFixed(2)}`;

    updateUSD(balance);
};

// Add transaction
form.addEventListener("submit", event => {

    event.preventDefault();

    const description = document.getElementById("description").value.trim();
    const amount = Number(document.getElementById("amount").value);
    const type = document.getElementById("type").value;
    const category = document.getElementById("category").value;
    const date = document.getElementById("date").value;

    if (!description || !date || !Number.isFinite(amount) || amount <= 0) {
        document.getElementById("error").innerText = "Enter valid details!";
        return;
    }

    transactions.push({
        id: Date.now(),
        description,
        amount,
        type,
        category,
        date
    });

    saveData();
    updateSummary();
    displayTransactions();
    displayChart();

    form.reset();

    const now = new Date();
    document.getElementById("date").value =
        `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,"0")}-${String(now.getDate()).padStart(2,"0")}`;

    document.getElementById("error").innerText = "";
});

// Display transactions
const displayTransactions = () => {

    list.innerHTML = "";

    const filter = document.getElementById("filter").value;

    const filtered = transactions.filter(item =>
        filter === "all" || item.type === filter
    );

    if (filtered.length === 0) {
        list.innerHTML = '<p class="empty">No transactions found.</p>';
        return;
    }

    filtered.forEach(({id, description, amount, type, category, date}) => {

        const div = document.createElement("div");
        div.className = "transaction";

        const details = document.createElement("div");

        const heading = document.createElement("h4");
        heading.innerText = description;

        const info = document.createElement("small");
        info.innerText = `${category} | ${date}`;

        details.append(heading, info);

        const actions = document.createElement("div");

        const price = document.createElement("span");
        price.className = type;
        price.innerText =
            `${type === "income" ? "+" : "-"}₹${amount.toFixed(2)}`;

        const deleteButton = document.createElement("button");
        deleteButton.className = "delete";
        deleteButton.innerText = "Delete";

        deleteButton.onclick = () => deleteTransaction(id);

        actions.append(price, deleteButton);
        div.append(details, actions);
        list.appendChild(div);

    });
};

// Delete transaction
const deleteTransaction = id => {

    transactions = transactions.filter(item => item.id !== id);

    saveData();
    updateSummary();
    displayTransactions();
    displayChart();
};

// Filter transactions
document.getElementById("filter").addEventListener("change", displayTransactions);

// Category-wise expense chart
const displayChart = () => {

    const chart = document.getElementById("chart");
    chart.innerHTML = "";

    const expenses = transactions.filter(
        item => item.type === "expense"
    );

    const categories = {};

    expenses.forEach(({category, amount}) => {
        categories[category] = (categories[category] || 0) + amount;
    });

    const total = expenses.reduce((sum, item) => sum + item.amount, 0);

    if (total === 0) {
        chart.innerHTML = '<p class="empty">No expenses available.</p>';
        return;
    }

    Object.entries(categories).forEach(([name, amount]) => {

        const percentage = amount / total * 100;

        chart.innerHTML += `
            <div class="chart-row">
                <p>${name} - ₹${amount.toFixed(2)}</p>
                <div class="chart-bar">
                    <div class="chart-fill" style="width:${percentage}%"></div>
                </div>
            </div>
        `;
    });
};

// Export CSV
document.getElementById("export").addEventListener("click", () => {

    if (transactions.length === 0) {
        alert("No transactions to export!");
        return;
    }

    const headings = ["Description", "Amount", "Type", "Category", "Date"];

    const rows = transactions.map(
        ({description, amount, type, category, date}) =>
            [description, amount, type, category, date]
    );

    const csv = [headings, ...rows]
        .map(row => row.map(value =>
            `"${String(value).replace(/"/g, '""')}"`
        ).join(","))
        .join("\n");

    const file = new Blob([csv], {type: "text/csv"});

    const link = document.createElement("a");
    link.href = URL.createObjectURL(file);
    link.download = "transactions.csv";
    link.click();

    URL.revokeObjectURL(link.href);
});

// Dark and light mode
document.getElementById("theme").addEventListener("click", () => {

    document.body.classList.toggle("dark");

    document.getElementById("theme").innerText =
        document.body.classList.contains("dark")
        ? "Light Mode" : "Dark Mode";
});

// Currency conversion API
let exchangeRate = null;

const updateUSD = balance => {

    document.getElementById("usd").innerText =
        exchangeRate === null
        ? "Not available"
        : `$${(balance * exchangeRate).toFixed(2)}`;
};

const getCurrencyRate = async () => {

    const message = document.getElementById("apiMessage");

    message.innerText = "Loading exchange rate...";

    try {
        const response = await fetch(
            "https://api.frankfurter.dev/v1/latest?base=INR&symbols=USD"
        );

        if (!response.ok) throw new Error("API error");

        const data = await response.json();

        exchangeRate = data.rates.USD;

        const income = transactions
            .filter(item => item.type === "income")
            .reduce((sum, item) => sum + item.amount, 0);

        const expense = transactions
            .filter(item => item.type === "expense")
            .reduce((sum, item) => sum + item.amount, 0);

        updateUSD(income - expense);

        message.innerText = "Exchange rate updated successfully.";

    } catch (error) {

        message.innerText = "Unable to load exchange rate. Try again.";

    }
};

document.getElementById("refresh").addEventListener("click", getCurrencyRate);

// Display saved transactions
updateSummary();
displayTransactions();
displayChart();
getCurrencyRate();
