require('dotenv').config();

const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const app = express();

app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 5000;

// =========================
// MongoDB Schemas
// =========================

const employeeSchema = new mongoose.Schema(
  {
    employeeId: {
      type: String,
      unique: true
    },
    name: String,
    email: String,
    department: String,
    seatId: {
      type: String,
      default: null
    }
  },
  {
    timestamps: true
  }
);

const seatSchema = new mongoose.Schema({
  seatId: {
    type: String,
    unique: true
  },
  floor: Number,
  zone: String,
  status: {
    type: String,
    enum: ['available', 'occupied'],
    default: 'available'
  }
});

const Employee = mongoose.model('Employee', employeeSchema);
const Seat = mongoose.model('Seat', seatSchema);

// =========================
// Seed Employees
// =========================

const seedEmployees = [
  ['EMP001', 'Rahul Verma', 'rahul.verma@company.com', 'Engineering', 'A-01'],
  ['EMP002', 'Priya Sharma', 'priya.sharma@company.com', 'Design', 'A-05'],
  ['EMP003', 'Ananya Singh', 'ananya.singh@company.com', 'HR', 'B-02'],
  ['EMP004', 'Arjun Mehta', 'arjun.mehta@company.com', 'Engineering', 'B-04'],
  ['EMP005', 'Neha Gupta', 'neha.gupta@company.com', 'Marketing', 'C-01'],
  ['EMP006', 'Vikram Rao', 'vikram.rao@company.com', 'Finance', 'C-03'],
  ['EMP007', 'Karan Patel', 'karan.patel@company.com', 'Engineering', 'A-08'],
  ['EMP008', 'Sneha Iyer', 'sneha.iyer@company.com', 'Product', 'B-07'],
  ['EMP009', 'Amit Kumar', 'amit.kumar@company.com', 'Sales', 'C-05'],
  ['EMP010', 'Riya Das', 'riya.das@company.com', 'Support', 'A-10'],
  ['EMP011', 'Mohit Jain', 'mohit.jain@company.com', 'Engineering', 'B-10'],
  ['EMP012', 'Simran Kaur', 'simran.kaur@company.com', 'Design', null]
].map(
  ([employeeId, name, email, department, seatId]) => ({
    employeeId,
    name,
    email,
    department,
    seatId
  })
);

// =========================
// Seed Seats
// =========================

const seedSeats = [];

for (let floor = 1; floor <= 3; floor++) {
  const letter = String.fromCharCode(64 + floor);

  for (let n = 1; n <= 12; n++) {
    seedSeats.push({
      seatId: `${letter}-${String(n).padStart(2, '0')}`,
      floor,
      zone: `Zone ${letter}`
    });
  }
}

// =========================
// Sync Seat Status
// =========================

async function syncSeatStatuses() {
  const used = (
    await Employee.find({
      seatId: { $ne: null }
    })
  ).map(e => e.seatId);

  await Seat.updateMany(
    {},
    {
      $set: {
        status: 'available'
      }
    }
  );

  if (used.length) {
    await Seat.updateMany(
      {
        seatId: {
          $in: used
        }
      },
      {
        $set: {
          status: 'occupied'
        }
      }
    );
  }
}

// =========================
// Seed Database
// =========================

async function seed() {
  if (await Employee.countDocuments() === 0) {
    await Employee.insertMany(seedEmployees);
    console.log('Employees seeded');
  }

  if (await Seat.countDocuments() === 0) {
    await Seat.insertMany(seedSeats);
    console.log('Seats seeded');
  }

  await syncSeatStatuses();
}

// =========================
// Health API
// =========================

app.get('/api/health', (req, res) => {
  res.json({
    ok: true,
    service: 'SeatFlow'
  });
});

// =========================
// Get Employees
// =========================

app.get('/api/employees', async (req, res) => {
  try {
    const employees = await Employee
      .find()
      .sort({ employeeId: 1 });

    res.json(employees);
  } catch (e) {
    res.status(500).json({
      message: e.message
    });
  }
});

// =========================
// Get Seats
// =========================

app.get('/api/seats', async (req, res) => {
  try {
    const seats = await Seat
      .find()
      .sort({ seatId: 1 });

    res.json(seats);
  } catch (e) {
    res.status(500).json({
      message: e.message
    });
  }
});

// =========================
// Move Employee
// =========================

async function moveEmployee(employee, seatId) {
  const seat = await Seat.findOne({
    seatId
  });

  if (!seat) {
    throw new Error(`Seat ${seatId} does not exist.`);
  }

  const occupant = await Employee.findOne({
    seatId
  });

  if (
    occupant &&
    occupant._id.toString() !== employee._id.toString()
  ) {
    throw new Error(
      `${seatId} is already occupied by ${occupant.name}.`
    );
  }

  employee.seatId = seatId;

  await employee.save();

  await syncSeatStatuses();
}

// =========================
// Manual Seat Assignment API
// =========================

app.put('/api/employees/:id/seat', async (req, res) => {
  try {
    const { seatId } = req.body;

    const employee = await Employee.findById(req.params.id);

    if (!employee) {
      return res.status(404).json({
        message: 'Employee not found.'
      });
    }

    await moveEmployee(employee, seatId);

    res.json({
      message: `${employee.name} is now assigned to ${seatId}.`
    });

  } catch (e) {
    res.status(400).json({
      message: e.message
    });
  }
});

// =========================
// Fallback AI Parser
// =========================

function fallbackParse(prompt, employees) {
  const clean = prompt.trim();

  const match = clean.match(
    /(?:move|assign|put|place)\s+(.+?)\s+(?:to|in|into|at)\s+([A-Z]-?\d{1,2})\s*$/i
  );

  if (!match) {
    return null;
  }

  const name = match[1].trim();

  const seat = match[2]
    .toUpperCase()
    .replace(
      /^([A-Z])-?(\d)$/,
      '$1-0$2'
    );

  const employee =
    employees.find(
      e =>
        e.name.toLowerCase() ===
        name.toLowerCase()
    ) ||
    employees.find(
      e =>
        e.name
          .toLowerCase()
          .includes(name.toLowerCase())
    );

  return employee
    ? {
        employeeId: employee.employeeId,
        seatId: seat
      }
    : null;
}

// =========================
// Gemini AI
// =========================

async function askGemini(prompt, employees) {
  if (!process.env.GEMINI_API_KEY) {
    return null;
  }

  const model =
    process.env.GEMINI_MODEL ||
    'gemini-2.0-flash';

  const context = employees
    .map(
      e =>
        `${e.employeeId}|${e.name}|${e.department}|${e.seatId || 'unassigned'}`
    )
    .join('\n');

  const system = `
You are an office seating assistant.

Convert the admin request into exactly one JSON object:

{"employeeId":"EMP001","seatId":"A-01"}

Only choose an employeeId from the provided list.

Only choose seats matching:
A-01 through A-12
B-01 through B-12
C-01 through C-12

If the request is not a seat move, return:

{"error":"INVALID"}

Do not include markdown.

Employees:
${context}
`;

  const url =
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
      process.env.GEMINI_API_KEY
    )}`;

  const response = await fetch(url, {
    method: 'POST',

    headers: {
      'Content-Type': 'application/json'
    },

    body: JSON.stringify({
      systemInstruction: {
        parts: [
          {
            text: system
          }
        ]
      },

      contents: [
        {
          parts: [
            {
              text: prompt
            }
          ]
        }
      ],

      generationConfig: {
        temperature: 0,
        responseMimeType: 'application/json'
      }
    })
  });

  if (!response.ok) {
    throw new Error(
      `Gemini API error (${response.status}).`
    );
  }

  const data = await response.json();

  const text =
    data.candidates?.[0]?.content?.parts?.[0]?.text;

  if (!text) {
    throw new Error(
      'Gemini returned no command.'
    );
  }

  return JSON.parse(text);
}

// =========================
// AI Seat Command API
// =========================

app.post('/api/ai/seat-command', async (req, res) => {
  try {
    const { prompt } = req.body;

    if (!prompt) {
      return res.status(400).json({
        message: 'Please enter an AI instruction.'
      });
    }

    const employees = await Employee.find();

    let command = null;
    let source = 'fallback';

    if (process.env.GEMINI_API_KEY) {
      try {
        command = await askGemini(
          prompt,
          employees
        );

        source = 'gemini';

      } catch (err) {
        console.warn(err.message);
        command = null;
      }
    }

    if (!command || command.error) {
      command = fallbackParse(
        prompt,
        employees
      );
    }

    if (!command) {
      return res.status(400).json({
        message:
          'I could not understand that request. Try: "Move Priya Sharma to A-12".'
      });
    }

    const employee = employees.find(
      e =>
        e.employeeId ===
        command.employeeId
    );

    if (!employee) {
      return res.status(400).json({
        message: 'Employee was not found.'
      });
    }

    await moveEmployee(
      employee,
      command.seatId
    );

    res.json({
      message:
        `${employee.name} moved to ${command.seatId}.`,
      source,
      employee: employee.name,
      seatId: command.seatId
    });

  } catch (e) {
    res.status(400).json({
      message: e.message
    });
  }
});

// =========================
// Serve React Build
// =========================

const clientDist = path.join(
  __dirname,
  '..',
  'client',
  'dist'
);

if (fs.existsSync(clientDist)) {
  app.use(
    express.static(clientDist)
  );

  app.get('*', (req, res) => {
    res.sendFile(
      path.join(
        clientDist,
        'index.html'
      )
    );
  });
}

// =========================
// Start Server
// =========================

async function start() {
  try {
    if (!process.env.MONGODB_URI) {
      throw new Error(
        'MONGODB_URI is missing.'
      );
    }

    await mongoose.connect(
      process.env.MONGODB_URI
    );

    console.log('MongoDB Connected');

    await seed();

    app.listen(
      PORT,
      '0.0.0.0',
      () => {
        console.log(
          `SeatFlow running on port ${PORT}`
        );
      }
    );

  } catch (e) {
    console.error(e);
    process.exit(1);
  }
}

start();