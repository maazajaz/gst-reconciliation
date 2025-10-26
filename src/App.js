import React, { useState } from 'react';
import './App.css';
import FileUpload from './components/FileUpload';
import ReconciliationResults from './components/ReconciliationResults';
import { performReconciliation } from './utils/reconciliation';

function App() {
  const [gstPortalData, setGstPortalData] = useState(null);
  const [companyData, setCompanyData] = useState(null);
  const [reconciliationResults, setReconciliationResults] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleReconcile = () => {
    if (!gstPortalData || !companyData) {
      alert('Please upload both Excel files before reconciling');
      return;
    }

    setLoading(true);
    setTimeout(() => {
      const results = performReconciliation(gstPortalData, companyData);
      setReconciliationResults(results);
      setLoading(false);
    }, 500);
  };

  const handleReset = () => {
    setGstPortalData(null);
    setCompanyData(null);
    setReconciliationResults(null);
  };

  return (
    <div className="App">
      <header className="App-header">
        <h1>GST Reconciliation Portal</h1>
        <p>Upload and reconcile GST data from portal and company records</p>
      </header>

      <div className="container">
        <div className="upload-section">
          <FileUpload
            title="GST Portal File"
            description="Upload Excel file from GST Portal"
            onDataLoaded={setGstPortalData}
            data={gstPortalData}
          />
          <FileUpload
            title="Company Records File"
            description="Upload your Company's Excel file"
            onDataLoaded={setCompanyData}
            data={companyData}
          />
        </div>

        <div className="action-buttons">
          <button
            className="btn btn-primary"
            onClick={handleReconcile}
            disabled={!gstPortalData || !companyData || loading}
          >
            {loading ? 'Processing...' : 'Reconcile Data'}
          </button>
          <button
            className="btn btn-secondary"
            onClick={handleReset}
            disabled={loading}
          >
            Reset
          </button>
        </div>

        {reconciliationResults && (
          <ReconciliationResults results={reconciliationResults} />
        )}
      </div>
    </div>
  );
}

export default App;
