#!/bin/bash
# SmartWaste Quick Setup Script
echo "🌿 SmartWaste Setup"
echo "==================="

# Install dependencies
echo "📦 Installing dependencies..."
cd backend && npm install

echo ""
echo "✅ Setup complete!"
echo ""
echo "Next steps:"
echo "  1. Edit backend/.env with your MongoDB URI"
echo "  2. Start MongoDB: mongod"
echo "  3. Run: cd backend && npm start"
echo "  4. Open: http://localhost:5000"
echo "  5. Create admin: POST http://localhost:5000/api/admin/setup"
echo "     Body: {\"name\":\"Admin\",\"email\":\"admin@smartwaste.in\",\"password\":\"admin123\"}"
echo "  6. Admin panel: http://localhost:5000/admin"
