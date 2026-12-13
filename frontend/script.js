
const API_URL = "https://janaseva-ai-8cwd.onrender.com/api/complaints";

const complaintForm = document.getElementById("complaintForm");

// Submit complaint to Flask backend
complaintForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const name = document.getElementById("name").value.trim();
    const category = document.getElementById("category").value;
    const description = document.getElementById("description").value.trim();
    const location = document.getElementById("location").value.trim();

    const message = document.getElementById("successMessage") ||
                    document.createElement("p");

    message.id = "successMessage";
    complaintForm.appendChild(message);
    message.textContent = "Submitting complaint...";
    message.style.color = "blue";

    try {
        const response = await fetch(API_URL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                name: name,
                category: category,
                description: description,
                location: location
            })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || "Could not submit complaint.");
        }

        const complaint = data.complaint;

        message.textContent =
            "Complaint submitted successfully! Your Complaint ID is: " +
            complaint.complaint_id;

        message.style.color = "green";
        message.style.fontWeight = "bold";

        complaintForm.reset();

    } catch (error) {
        message.textContent = error.message;
        message.style.color = "red";
    }
});


// Track complaint using Flask backend
const trackBox = document.querySelector(".track-box");
const trackInput = trackBox.querySelector("input");
const trackButton = trackBox.querySelector("button");

trackButton.addEventListener("click", async function() {

    const enteredId = trackInput.value.trim();

    let result = document.getElementById("trackResult");

    if (!result) {
        result = document.createElement("p");
        result.id = "trackResult";
        trackBox.after(result);
    }

    if (!enteredId) {
        result.textContent = "Please enter a complaint ID.";
        result.style.color = "red";
        return;
    }

    result.textContent = "Searching...";
    result.style.color = "blue";

    try {
        const response = await fetch(
            API_URL + "/" + encodeURIComponent(enteredId)
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || "Complaint not found.");
        }

        const complaint = data.complaint;

        result.innerHTML = "";

        const details = [
            "Complaint ID: " + complaint.complaint_id,
            "Category: " + complaint.category,
            "Department: " + complaint.department,
            "Location: " + complaint.location,
            "Status: " + complaint.status
        ];

        details.forEach(function(detail) {
            const paragraph = document.createElement("p");
            paragraph.textContent = detail;
            result.appendChild(paragraph);
        });

        result.style.color = "green";

    } catch (error) {
        result.textContent = error.message;
        result.style.color = "red";
    }
});
