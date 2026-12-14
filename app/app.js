
const API = "http://localhost:3000";

// API request function
async function request(endpoint, method = "GET", data = null) {
    const options = {
        method,
        headers: { "Content-Type": "application/json" }
    };

    if (data) {
        options.body = JSON.stringify(data);
    }

    const response = await fetch(`${API}/${endpoint}`, options);

    if (!response.ok) {
        throw new Error("API request failed");
    }

    if (response.status === 204) return null;

    return response.json();
}

// Show selected page
function showPage(page, link) {
    document.querySelectorAll(".page").forEach(p =>
        p.classList.add("d-none")
    );

    document.getElementById(page).classList.remove("d-none");

    document.querySelectorAll(".nav-link").forEach(a =>
        a.classList.remove("active")
    );

    if (link) link.classList.add("active");

    if (page === "dashboard") loadDashboard();
    if (page === "patients") loadPatients();
    if (page === "doctors") loadDoctors();
    if (page === "appointments") loadAppointments();
    if (page === "departments") loadDepartments();
}

// Sidebar mobile toggle
function toggleSidebar() {
    document.querySelector(".sidebar").classList.toggle("show");
}

// Dashboard
async function loadDashboard() {
    try {
        const [patients, doctors, appointments, departments] =
            await Promise.all([
                request("patients"),
                request("doctors"),
                request("appointments"),
                request("departments")
            ]);

        document.getElementById("totalPatients").textContent = patients.length;
        document.getElementById("totalDoctors").textContent = doctors.length;
        document.getElementById("totalAppointments").textContent = appointments.length;
        document.getElementById("totalDepartments").textContent = departments.length;

        const recent = appointments.slice(-5).reverse();

        document.getElementById("dashboardAppointments").innerHTML =
            recent.map(a => `
                <tr>
                    <td>${escapeHTML(a.patientName)}</td>
                    <td>${escapeHTML(a.doctorName)}</td>
                    <td>${escapeHTML(a.date)}</td>
                    <td><span class="badge-status">${escapeHTML(a.status)}</span></td>
                </tr>
            `).join("") || `<tr><td colspan="4">No appointments found</td></tr>`;

    } catch (error) {
        showError(error);
    }
}

// Safe HTML text
function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

// PATIENT MANAGEMENT

const patientForm = document.getElementById("patientForm");

patientForm.addEventListener("submit", async function(e) {
    e.preventDefault();

    const id = document.getElementById("patientId").value;

    const patient = {
        name: document.getElementById("patientName").value.trim(),
        age: Number(document.getElementById("patientAge").value),
        gender: document.getElementById("patientGender").value,
        phone: document.getElementById("patientPhone").value.trim(),
        disease: document.getElementById("patientDisease").value.trim()
    };

    if (!patient.name || !patient.phone || !patient.disease ||
        patient.age < 1 || patient.age > 120) {
        alert("Please enter valid patient details.");
        return;
    }

    try {
        if (id) {
            await request(`patients/${id}`, "PUT", patient);
            alert("Patient updated successfully!");
        } else {
            await request("patients", "POST", patient);
            alert("Patient added successfully!");
        }

        patientForm.reset();
        clearPatientForm();
        loadPatients();
        loadDashboard();

    } catch (error) {
        showError(error);
    }
});

async function loadPatients() {
    try {
        const patients = await request("patients");

        document.getElementById("patientTable").innerHTML =
            patients.map(p => `
                <tr>
                    <td>${escapeHTML(p.id)}</td>
                    <td>${escapeHTML(p.name)}</td>
                    <td>${escapeHTML(p.age)}</td>
                    <td>${escapeHTML(p.gender)}</td>
                    <td>${escapeHTML(p.phone)}</td>
                    <td>${escapeHTML(p.disease)}</td>
                    <td>
                        <button class="btn btn-sm btn-warning"
                        onclick="editPatient('${p.id}')">
                            Edit
                        </button>

                        <button class="btn btn-sm btn-danger"
                        onclick="deletePatient('${p.id}')">
                            Delete
                        </button>
                    </td>
                </tr>
            `).join("") || `<tr><td colspan="7">No patients found</td></tr>`;

    } catch (error) {
        showError(error);
    }
}

async function editPatient(id) {
    try {
        const p = await request(`patients/${id}`);

        document.getElementById("patientId").value = p.id;
        document.getElementById("patientName").value = p.name;
        document.getElementById("patientAge").value = p.age;
        document.getElementById("patientGender").value = p.gender;
        document.getElementById("patientPhone").value = p.phone;
        document.getElementById("patientDisease").value = p.disease;

        window.scrollTo({ top: 0, behavior: "smooth" });

    } catch (error) {
        showError(error);
    }
}

async function deletePatient(id) {
    if (!confirm("Are you sure you want to delete this patient?")) return;

    try {
        await request(`patients/${id}`, "DELETE");
        loadPatients();
        loadDashboard();
        alert("Patient deleted!");

    } catch (error) {
        showError(error);
    }
}

function clearPatientForm() {
    document.getElementById("patientId").value = "";
}

document.getElementById("patientSearch").addEventListener("input", function() {
    const search = this.value.toLowerCase();

    document.querySelectorAll("#patientTable tr").forEach(row => {
        row.style.display = row.textContent.toLowerCase().includes(search)
            ? ""
            : "none";
    });
});

// DOCTOR MANAGEMENT

document.getElementById("doctorForm").addEventListener("submit", async function(e) {
    e.preventDefault();

    const doctor = {
        name: document.getElementById("doctorName").value.trim(),
        specialty: document.getElementById("doctorSpecialty").value.trim(),
        phone: document.getElementById("doctorPhone").value.trim()
    };

    if (!doctor.name || !doctor.specialty || !doctor.phone) return;

    try {
        await request("doctors", "POST", doctor);
        this.reset();
        loadDoctors();
        loadDashboard();
        alert("Doctor added successfully!");

    } catch (error) {
        showError(error);
    }
});

async function loadDoctors() {
    try {
        const doctors = await request("doctors");

        document.getElementById("doctorTable").innerHTML =
            doctors.map(d => `
                <tr>
                    <td>${escapeHTML(d.id)}</td>
                    <td>${escapeHTML(d.name)}</td>
                    <td>${escapeHTML(d.specialty)}</td>
                    <td>${escapeHTML(d.phone)}</td>
                    <td>
                        <button class="btn btn-sm btn-danger"
                        onclick="deleteDoctor('${d.id}')">
                            Delete
                        </button>
                    </td>
                </tr>
            `).join("") || `<tr><td colspan="5">No doctors found</td></tr>`;

        document.getElementById("appointmentDoctor").innerHTML =
            '<option value="">Select Doctor</option>' +
            doctors.map(d => `
                <option value="${escapeHTML(d.id)}">
                    ${escapeHTML(d.name)} - ${escapeHTML(d.specialty)}
                </option>
            `).join("");

    } catch (error) {
        showError(error);
    }
}

async function deleteDoctor(id) {
    if (!confirm("Delete this doctor?")) return;

    try {
        await request(`doctors/${id}`, "DELETE");
        loadDoctors();
        loadDashboard();
        alert("Doctor deleted!");

    } catch (error) {
        showError(error);
    }
}

// APPOINTMENT MANAGEMENT

document.getElementById("appointmentForm").addEventListener("submit", async function(e) {
    e.preventDefault();

    const patientId = document.getElementById("appointmentPatient").value;
    const doctorId = document.getElementById("appointmentDoctor").value;
    const date = document.getElementById("appointmentDate").value;
    const time = document.getElementById("appointmentTime").value;

    if (!date || !time || date < new Date().toLocaleDateString("en-CA")) {
        alert("Please select a valid date and time.");
        return;
    }

    try {
        const [patient, doctor] = await Promise.all([
            request(`patients/${patientId}`),
            request(`doctors/${doctorId}`)
        ]);

        const appointments = await request("appointments");

        const conflict = appointments.some(a =>
            a.doctorId === doctorId &&
            a.date === date &&
            a.time === time &&
            a.status !== "Cancelled"
        );

        if (conflict) {
            alert("This doctor already has an appointment at that time.");
            return;
        }

        const appointment = {
            patientId,
            patientName: patient.name,
            doctorId,
            doctorName: doctor.name,
            date,
            time,
            status: "Confirmed"
        };

        await request("appointments", "POST", appointment);

        this.reset();
        loadAppointments();
        loadDashboard();

        alert("Appointment booked successfully!");

    } catch (error) {
        showError(error);
    }
});

async function loadAppointments() {
    try {
        const [appointments, patients] = await Promise.all([
            request("appointments"),
            request("patients")
        ]);

        document.getElementById("appointmentPatient").innerHTML =
            '<option value="">Select Patient</option>' +
            patients.map(p => `
                <option value="${escapeHTML(p.id)}">
                    ${escapeHTML(p.name)}
                </option>
            `).join("");

        document.getElementById("appointmentTable").innerHTML =
            appointments.map(a => `
                <tr>
                    <td>${escapeHTML(a.id)}</td>
                    <td>${escapeHTML(a.patientName)}</td>
                    <td>${escapeHTML(a.doctorName)}</td>
                    <td>${escapeHTML(a.date)}</td>
                    <td>${escapeHTML(a.time)}</td>
                    <td>${escapeHTML(a.status)}</td>
                    <td>
                        ${a.status !== "Cancelled" ? `
                        <button class="btn btn-sm btn-danger"
                        onclick="cancelAppointment('${a.id}')">
                            Cancel
                        </button>` : "Cancelled"}
                    </td>
                </tr>
            `).join("") || `<tr><td colspan="7">No appointments found</td></tr>`;

        await loadDoctors();

    } catch (error) {
        showError(error);
    }
}

async function cancelAppointment(id) {
    if (!confirm("Cancel this appointment?")) return;

    try {
        await request(`appointments/${id}`, "PATCH", {
            status: "Cancelled"
        });

        loadAppointments();
        loadDashboard();

    } catch (error) {
        showError(error);
    }
}

// DEPARTMENT MANAGEMENT

document.getElementById("departmentForm").addEventListener("submit", async function(e) {
    e.preventDefault();

    const name = document.getElementById("departmentName").value.trim();

    if (!name) return;

    try {
        const departments = await request("departments");

        if (departments.some(d => d.name.toLowerCase() === name.toLowerCase())) {
            alert("Department already exists!");
            return;
        }

        await request("departments", "POST", { name });

        this.reset();
        loadDepartments();
        loadDashboard();

    } catch (error) {
        showError(error);
    }
});

async function loadDepartments() {
    try {
        const departments = await request("departments");

        document.getElementById("departmentList").innerHTML =
            departments.map(d => `
                <div class="col-md-4">
                    <div class="department-card">
                        <i class="bi bi-hospital"></i>
                        ${escapeHTML(d.name)}

                        <button class="btn btn-sm btn-danger float-end"
                        onclick="deleteDepartment('${d.id}')">
                            Delete
                        </button>
                    </div>
                </div>
            `).join("") || "No departments found";

    } catch (error) {
        showError(error);
    }
}

async function deleteDepartment(id) {
    if (!confirm("Delete this department?")) return;

    try {
        await request(`departments/${id}`, "DELETE");
        loadDepartments();
        loadDashboard();

    } catch (error) {
        showError(error);
    }
}

// Error handling
function showError(error) {
    console.error(error);
    alert("Something went wrong. Please check whether the API server is running.");
}

// Initial loading
document.addEventListener("DOMContentLoaded", () => {
    loadDashboard();
    loadDoctors();
    loadPatients();
});
