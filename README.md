# Professional Expense Manager - Odoo-Inspired Design

A modern, professional expense tracking application built with React and Node.js, featuring an Odoo-inspired user interface design. Perfect for the Odoo Hackathon submission.

## 🎨 Design Philosophy

This expense tracker has been completely redesigned with Odoo's professional aesthetic in mind:

- **Clean, Modern Interface**: Inspired by Odoo's design language with professional color schemes
- **Fully Responsive**: Works seamlessly across desktop, tablet, and mobile devices
- **Professional Components**: Custom CSS components that mirror Odoo's UI patterns
- **Intuitive Navigation**: Tab-based navigation with clear visual hierarchy
- **Data Visualization**: Simple chart components for expense analytics

## ✨ Features

### 🏢 Multi-Role Support

- **Employee Dashboard**: Submit and track personal expenses
- **Manager Dashboard**: Review and approve team expenses
- **Admin Dashboard**: Complete system administration and oversight

### 📊 Professional UI Components

- **Odoo-Style Cards**: Clean, shadowed cards with proper headers and bodies
- **Professional Forms**: Styled form controls with proper validation
- **Status Badges**: Color-coded status indicators for different expense states
- **Data Tables**: Professional table layouts with hover effects and proper spacing
- **Modal Dialogs**: Clean, centered modals for forms and confirmations

### 🎯 Key Functionality

- **Expense Submission**: Easy-to-use forms with validation
- **Approval Workflows**: Multi-step approval processes
- **Real-time Analytics**: Dashboard statistics and simple charts
- **Currency Support**: Multi-currency expense tracking
- **Receipt Management**: File upload support for receipts
- **User Management**: Complete user lifecycle management

## 🚀 Getting Started

### Prerequisites

- Node.js 18+
- MySQL database
- npm or yarn package manager

### Installation

1. **Clone the repository**

   ```bash
   git clone <repository-url>
   cd Odoo-x-Amalthea_2025
   ```

2. **Backend Setup**

   ```bash
   cd backend
   npm install

   # Configure your database connection in .env
   cp .env.example .env
   # Edit .env with your database credentials

   # Initialize the database
   npx prisma migrate dev
   npx prisma generate

   # Start the backend server
   npm start
   ```

3. **Frontend Setup**

   ```bash
   cd ../frontend
   npm install

   # Start the development server
   npm run dev
   ```

4. **Access the Application**
   - Frontend: http://localhost:5173 (or next available port)
   - Backend API: http://localhost:5001

## 🎨 Design System

### Color Palette

- **Primary**: `#017e84` (Odoo Teal)
- **Secondary**: `#8f5a9f` (Purple accent)
- **Success**: `#28a745` (Green)
- **Warning**: `#ffc107` (Yellow)
- **Danger**: `#dc3545` (Red)

### Typography

- **Font Family**: System fonts (-apple-system, BlinkMacSystemFont, 'Segoe UI', etc.)
- **Headings**: Bold, proper hierarchy
- **Body Text**: Clear, readable sizing

### Components

- **Cards**: White background, subtle shadows, rounded corners
- **Buttons**: Professional styling with hover effects
- **Forms**: Clean inputs with proper focus states
- **Tables**: Zebra striping, hover effects, proper spacing

## 📱 Responsive Design

The application is fully responsive with breakpoints for:

- **Mobile**: < 768px (Single column layouts, stacked navigation)
- **Tablet**: 768px - 1024px (Adapted grid layouts)
- **Desktop**: > 1024px (Full feature layouts)

## 🔧 Architecture

### Frontend (React)

```
frontend/
├── src/
│   ├── components/          # Reusable UI components
│   ├── pages/              # Main application pages
│   │   ├── Login.jsx       # Professional login form
│   │   ├── Signup.jsx      # Company registration
│   │   ├── EmployeeDashboard.jsx  # Employee interface
│   │   ├── ManagerDashboard.jsx   # Manager interface
│   │   └── AdminDashboard.jsx     # Admin interface
│   ├── services/           # API and authentication services
│   └── styles.css          # Odoo-inspired CSS framework
```

### Backend (Node.js + Express)

```
backend/
├── routes/                 # API endpoints
├── middleware/            # Authentication & authorization
├── prisma/               # Database schema and client
└── server.js            # Main server file
```

## 🎯 Key Features Implemented

### 1. Professional Dashboard Design

- **Statistics Cards**: Key metrics with icons and colors
- **Tab Navigation**: Clean, intuitive navigation
- **Action Buttons**: Professional button styling
- **Data Tables**: Sortable, searchable expense lists

### 2. Expense Management

- **Smart Forms**: Validation, categories, currencies
- **Status Tracking**: Visual status indicators
- **Approval Workflow**: Multi-step approval process
- **Receipt Handling**: File upload and storage

### 3. Analytics & Reporting

- **Simple Charts**: CSS-based bar and pie charts
- **Spending Trends**: Monthly expense visualization
- **Category Breakdown**: Expense categorization
- **Real-time Stats**: Live dashboard updates

### 4. User Experience

- **Loading States**: Professional loading indicators
- **Error Handling**: User-friendly error messages
- **Form Validation**: Real-time input validation
- **Responsive Design**: Mobile-first approach

## 🛠 Customization

### Adding New Charts

The application includes a simple chart component (`SimpleChart.jsx`) that can be extended:

```jsx
import SimpleChart from "../components/SimpleChart";

const chartData = [
  { label: "Travel", value: 1200 },
  { label: "Meals", value: 800 },
  // ... more data
];

<SimpleChart data={chartData} type="bar" title="Monthly Expenses" />;
```

### Styling Customization

The Odoo-inspired styles are defined in `styles.css` with CSS custom properties:

```css
:root {
  --odoo-primary: #017e84;
  --odoo-secondary: #8f5a9f;
  /* Customize colors here */
}
```

## 🚀 Deployment

### Production Build

```bash
# Frontend
cd frontend
npm run build

# Backend
cd backend
npm run build  # if you have a build script
```

### Environment Variables

Create production `.env` files with:

- Database connection strings
- JWT secrets
- API endpoints
- File upload paths

## 🔐 Security Features

- **JWT Authentication**: Secure token-based auth
- **Role-based Access**: Proper permission system
- **Input Validation**: Server-side validation
- **SQL Injection Protection**: Prisma ORM protection

## 📈 Performance Optimizations

- **Lazy Loading**: Components loaded on demand
- **Optimized Images**: Proper image handling
- **Caching**: API response caching
- **Minified Assets**: Production-ready builds

## 🤝 Contributing

This project was built for the Odoo Hackathon with focus on:

- Professional UI/UX matching Odoo's design standards
- Scalable architecture for enterprise use
- Comprehensive expense management features
- Mobile-responsive design

## 📄 License

This project is created for the Odoo Hackathon 2025.

## 🎉 Hackathon Submission

This expense tracker demonstrates:

- **Odoo Design Principles**: Professional, clean interface
- **Full-stack Capabilities**: Complete React + Node.js application
- **Business Logic**: Real-world expense management workflows
- **Responsive Design**: Works on all devices
- **Professional Quality**: Production-ready code and design

Perfect for businesses looking to manage expenses with the same level of professionalism they expect from Odoo's ecosystem.
