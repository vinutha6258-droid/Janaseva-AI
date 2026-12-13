
const API_URL = "https://janaseva-ai-8cwd.onrender.com/api/admin/complaints";

let allComplaints = [];

// Load complaints from backend
async function loadComplaints() {
    const table = document.getElementById("complaintsTable");
    const message = document.getElementById("dashboardMessage");

    table.innerHTML = "<tr><td colspan='8'>Loading...</td></tr>";

    try {
        const response = await fetch(API_URL);

        if (!response.ok) {
            throw new Error("Unable to load complaints.");
        }

        const data = await response.json();
        allComplaints = data.complaints;

        updateStatistics();
        filterComplaints();

        message.textContent = "Complaints loaded successfully!";
        message.style.color = "green";

    } catch (error) {
        table.innerHTML =
            "<tr><td colspan='8'>Unable to connect to backend.</td></tr>";

        message.textContent = error.message;
        message.style.color = "red";
    }
}


// Update dashboard statistics
function updateStatistics() {
    document.getElementById("totalCount").textContent =
        allComplaints.length;

    document.getElementById("submittedCount").textContent =
        allComplaints.filter(c => c.status === "Submitted").length;

    document.getElementById("progressCount").textContent =
        allComplaints.filter(c => c.status === "In Progress").length;

    document.getElementById("resolvedCount").textContent =
        allComplaints.filter(c => c.status === "Resolved").length;
}


// Display complaints
function displayComplaints(complaints) {
    const table = document.getElementById("complaintsTable");

    table.innerHTML = "";

    if (complaints.length === 0) {
        table.innerHTML =
            "<tr><td colspan='8'>No matching complaints found.</td></tr>";
        return;
    }

    complaints.forEach(function(complaint) {
        const row = document.createElement("tr");

        const values = [
            complaint.complaint_id,
            complaint.name,
            complaint.selected_category || "Not available",
            complaint.ai_category || "Not available",
            complaint.location,
            complaint.department
        ];

        values.forEach(function(value) {
            const cell = document.createElement("td");
            cell.textContent = value;
            row.appendChild(cell);
        });

        // Status dropdown
        const statusCell = document.createElement("td");
        const select = document.createElement("select");

        ["Submitted", "In Progress", "Resolved"].forEach(function(status) {
            const option = document.createElement("option");

            option.value = status;
            option.textContent = status;

            if (complaint.status === status) {
                option.selected = true;
            }

            select.appendChild(option);
        });

        statusCell.appendChild(select);
        row.appendChild(statusCell);

        // Action buttons
        const actionCell = document.createElement("td");

        const viewButton = document.createElement("button");
        viewButton.textContent = "View Details";
        viewButton.className = "view-btn";

        viewButton.addEventListener("click", function() {
            showComplaintDetails(complaint);
        });

        actionCell.appendChild(viewButton);

        const updateButton = document.createElement("button");
        updateButton.textContent = "Update";
        updateButton.className = "status-btn";

        updateButton.addEventListener("click", function() {
            updateStatus(complaint.complaint_id, select.value);
        });

        actionCell.appendChild(updateButton);

        row.appendChild(actionCell);
        table.appendChild(row);
    });
}


// Search and filter complaints
function filterComplaints() {
    const searchText = document
        .getElementById("searchInput")
        .value.toLowerCase()
        .trim();

    const selectedCategory =
        document.getElementById("categoryFilter").value;

    const selectedStatus =
        document.getElementById("statusFilter").value;

    const filteredComplaints = allComplaints.filter(function(complaint) {

        const matchesSearch =
            (complaint.complaint_id || "").toLowerCase().includes(searchText) ||
            (complaint.name || "").toLowerCase().includes(searchText);

        // Filter using citizen-selected category
        const matchesCategory =
            selectedCategory === "" ||
            complaint.selected_category === selectedCategory;

        const matchesStatus =
            selectedStatus === "" ||
            complaint.status === selectedStatus;

        return matchesSearch && matchesCategory && matchesStatus;
    });

    displayComplaints(filteredComplaints);
}


// Show complaint details
function showComplaintDetails(complaint) {
    document.getElementById("detailId").textContent =
        complaint.complaint_id;

    document.getElementById("detailName").textContent =
        complaint.name;

    document.getElementById("detailSelectedCategory").textContent =
        complaint.selected_category || "Not available";

    document.getElementById("detailAiCategory").textContent =
        complaint.ai_category || "Not available";

    document.getElementById("detailDescription").textContent =
        complaint.description;

    document.getElementById("detailLocation").textContent =
        complaint.location;

    document.getElementById("detailDepartment").textContent =
        complaint.department;

    document.getElementById("detailStatus").textContent =
        complaint.status;

    document.getElementById("detailsModal").hidden = false;
}


// Close popup
document.getElementById("closeModal").addEventListener("click", function() {
    document.getElementById("detailsModal").hidden = true;
});


// Close popup when clicking outside
document.getElementById("detailsModal").addEventListener("click", function(event) {
    if (event.target === this) {
        this.hidden = true;
    }
});


// Update complaint status
async function updateStatus(complaintId, status) {
    const message = document.getElementById("dashboardMessage");

    try {
        const response = await fetch(
            API_URL + "/" + encodeURIComponent(complaintId),
            {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ status: status })
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || "Status update failed.");
        }

        message.textContent = data.message;
        message.style.color = "green";

        await loadComplaints();

    } catch (error) {
        message.textContent = error.message;
        message.style.color = "red";
    }
}


// Search input event
document.getElementById("searchInput").addEventListener(
    "input",
    filterComplaints
);

// Category filter event
document.getElementById("categoryFilter").addEventListener(
    "change",
    filterComplaints
);

// Status filter event
document.getElementById("statusFilter").addEventListener(
    "change",
    filterComplaints
);

// Refresh button
document.getElementById("refreshBtn").addEventListener(
    "click",
    loadComplaints
);


// Initial load
loadComplaints();
