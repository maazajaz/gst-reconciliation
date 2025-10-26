# GST Reconciliation Portal

A React-based web application for reconciling GST data between portal records and company records.

## Features

- 📊 **Excel File Upload**: Upload two Excel files (GST Portal data and Company records)
- 🔍 **Smart Matching**: Automatically matches entries based on party names and GST amounts
- 💰 **GST Components**: Reconciles IGST, CGST, and SGST separately
- 📈 **Detailed Results**: View perfect matches, partial matches, and unmatched records
- 📥 **Export Results**: Download reconciliation results as Excel file
- 🎨 **Modern UI**: Clean and responsive design

## Getting Started

### Prerequisites

- Node.js (v14 or higher)
- npm or yarn

### Installation

1. Install dependencies:
```bash
npm install
```

2. Start the development server:
```bash
npm start
```

3. Open [http://localhost:3000](http://localhost:3000) in your browser

## Usage

1. **Upload Files**: 
   - Upload the Excel file from GST Portal
   - Upload your company's Excel file

2. **Reconcile**: 
   - Click the "Reconcile Data" button to start the reconciliation process

3. **View Results**: 
   - **Summary**: Overview of reconciliation statistics
   - **Perfect Matches**: Entries that match exactly in both files
   - **Partial Matches**: Entries where party names match but amounts differ
   - **Unmatched Portal**: Entries only in GST Portal file
   - **Unmatched Company**: Entries only in company file

4. **Export**: 
   - Click "Export to Excel" to download results

## Excel File Format

Your Excel files should contain the following columns:

### Required Columns:
- **Party Name**: Name of the party/vendor/customer (can be named "Party", "Name", "Supplier", "Vendor", or "Customer")
- **IGST**: Integrated GST amount
- **CGST**: Central GST amount
- **SGST**: State GST amount

The application automatically detects column names, so exact column names are flexible as long as they contain the keywords mentioned above.

### Example Format:

| Party Name | IGST | CGST | SGST |
|------------|------|------|------|
| ABC Ltd    | 1000 | 0    | 0    |
| XYZ Corp   | 0    | 500  | 500  |

## Technologies Used

- **React**: Frontend framework
- **XLSX**: Excel file parsing and generation
- **CSS3**: Styling with gradients and animations

## Project Structure

```
src/
├── components/
│   ├── FileUpload.js          # File upload component
│   ├── FileUpload.css
│   ├── ReconciliationResults.js   # Results display component
│   └── ReconciliationResults.css
├── utils/
│   └── reconciliation.js      # Reconciliation logic
├── App.js                     # Main application component
├── App.css
├── index.js                   # Application entry point
└── index.css
```

## Features in Detail

### Smart Matching Algorithm
- Normalizes party names (removes special characters, case-insensitive)
- Matches based on party name first
- Compares IGST, CGST, and SGST amounts
- Allows for small rounding differences (< 0.01)

### Results Classification
- **Perfect Match**: Party name and all GST amounts match
- **Partial Match**: Party name matches but amounts differ
- **Unmatched**: Entry exists in only one file

## Building for Production

```bash
npm run build
```

This creates an optimized production build in the `build` folder.

## License

This project is created for GST reconciliation purposes.

## Support

For issues or questions, please contact the development team.
