import React, { useState, useMemo } from 'react';
import * as XLSX from 'xlsx';
import './ReconciliationResults.css';

const ReconciliationResults = ({ results }) => {
  const [activeTab, setActiveTab] = useState('summary');
  const [searchTerm, setSearchTerm] = useState('');

  const formatAmount = (amount) => {
    return amount ? amount.toFixed(2) : '0.00';
  };

  // Filter and sort functions
  const filterAndSortData = (data, searchTerm) => {
    if (!data) return [];
    
    let filtered = data;
    
    // Apply search filter
    if (searchTerm) {
      const search = searchTerm.toLowerCase();
      filtered = data.filter(item => {
        const partyName = (item.partyName || '').toLowerCase();
        const portalParty = (item.portalData?.Trade_Legal_name || '').toLowerCase();
        const companyParty = (item.companyData?.PARTY || item.data?.PARTY || '').toLowerCase();
        
        return partyName.includes(search) || 
               portalParty.includes(search) || 
               companyParty.includes(search);
      });
    }
    
    // Sort alphabetically by party name
    return filtered.sort((a, b) => {
      const nameA = (a.partyName || 
                     a.portalData?.Trade_Legal_name || 
                     a.companyData?.PARTY || 
                     a.data?.PARTY || '').toUpperCase();
      const nameB = (b.partyName || 
                     b.portalData?.Trade_Legal_name || 
                     b.companyData?.PARTY || 
                     b.data?.PARTY || '').toUpperCase();
      return nameA.localeCompare(nameB);
    });
  };

  // Memoized filtered and sorted data
  const filteredMatched = useMemo(() => 
    filterAndSortData(results.matched, searchTerm), 
    [results.matched, searchTerm]
  );
  
  const filteredPartialMatches = useMemo(() => 
    filterAndSortData(results.partialMatches, searchTerm), 
    [results.partialMatches, searchTerm]
  );
  
  const filteredUnmatchedPortal = useMemo(() => 
    filterAndSortData(results.unmatchedPortal, searchTerm), 
    [results.unmatchedPortal, searchTerm]
  );
  
  const filteredUnmatchedCompany = useMemo(() => 
    filterAndSortData(results.unmatchedCompany, searchTerm), 
    [results.unmatchedCompany, searchTerm]
  );

  const exportToExcel = () => {
    const wb = XLSX.utils.book_new();

    // Summary Sheet
    const summaryData = [
      ['GST Reconciliation Summary', ''],
      ['', ''],
      ['Total Portal Records', results.summary.totalPortalRecords],
      ['Total Company Records', results.summary.totalCompanyRecords],
      ['Perfect Matches', results.summary.perfectMatches],
      ['Partial Matches (Amount Mismatch)', results.summary.partialMatches],
      ['Unmatched Portal Records', results.summary.unmatchedPortal],
      ['Unmatched Company Records', results.summary.unmatchedCompany],
    ];
    const summarySheet = XLSX.utils.aoa_to_sheet(summaryData);
    XLSX.utils.book_append_sheet(wb, summarySheet, 'Summary');

    // Matched Records Sheet
    if (results.matched.length > 0) {
      const matchedData = results.matched.map(item => ({
        'Party Name': item.partyName,
        'Portal Invoice No': item.portalData?.Invoice_Details || '',
        'Portal Date': item.portalData?.Invoice_Date || '',
        'Company Vch No': item.companyData?.Vch_No_ || '',
        'Company Date': item.companyData?.Date || '',
        'Portal IGST': formatAmount(item.portal.igst),
        'Portal CGST': formatAmount(item.portal.cgst),
        'Portal SGST': formatAmount(item.portal.sgst),
        'Portal Total': formatAmount(item.portal.total),
        'Company IGST': formatAmount(item.company.igst),
        'Company CGST': formatAmount(item.company.cgst),
        'Company SGST': formatAmount(item.company.sgst),
        'Company Total': formatAmount(item.company.total),
      }));
      const matchedSheet = XLSX.utils.json_to_sheet(matchedData);
      XLSX.utils.book_append_sheet(wb, matchedSheet, 'Perfect Matches');
    }

    // Partial Matches Sheet
    if (results.partialMatches.length > 0) {
      const partialData = results.partialMatches.map(item => ({
        'Party Name': item.partyName,
        'Portal Invoice No': item.portalData?.Invoice_Details || '',
        'Portal Date': item.portalData?.Invoice_Date || '',
        'Company Vch No': item.companyData?.Vch_No_ || '',
        'Company Date': item.companyData?.Date || '',
        'Portal IGST': formatAmount(item.portal.igst),
        'Portal CGST': formatAmount(item.portal.cgst),
        'Portal SGST': formatAmount(item.portal.sgst),
        'Portal Total': formatAmount(item.portal.total),
        'Company IGST': formatAmount(item.company.igst),
        'Company CGST': formatAmount(item.company.cgst),
        'Company SGST': formatAmount(item.company.sgst),
        'Company Total': formatAmount(item.company.total),
        'Difference IGST': formatAmount(item.difference.igst),
        'Difference CGST': formatAmount(item.difference.cgst),
        'Difference SGST': formatAmount(item.difference.sgst),
        'Difference Total': formatAmount(item.difference.total),
      }));
      const partialSheet = XLSX.utils.json_to_sheet(partialData);
      XLSX.utils.book_append_sheet(wb, partialSheet, 'Partial Matches');
    }

    // Unmatched Portal Sheet
    if (results.unmatchedPortal.length > 0) {
      const unmatchedPortalData = results.unmatchedPortal.map(item => ({
        'Party Name': item.partyName,
        'Invoice No': item.data?.Invoice_Details || '',
        'Date': item.data?.Invoice_Date || '',
        'IGST': formatAmount(item.igst),
        'CGST': formatAmount(item.cgst),
        'SGST': formatAmount(item.sgst),
        'Total': formatAmount(item.total),
      }));
      const unmatchedPortalSheet = XLSX.utils.json_to_sheet(unmatchedPortalData);
      XLSX.utils.book_append_sheet(wb, unmatchedPortalSheet, 'Unmatched Portal');
    }

    // Unmatched Company Sheet
    if (results.unmatchedCompany.length > 0) {
      const unmatchedCompanyData = results.unmatchedCompany.map(item => ({
        'Party Name': item.partyName,
        'Vch No': item.data?.Vch_No_ || '',
        'Date': item.data?.Date || '',
        'IGST': formatAmount(item.igst),
        'CGST': formatAmount(item.cgst),
        'SGST': formatAmount(item.sgst),
        'Total': formatAmount(item.total),
      }));
      const unmatchedCompanySheet = XLSX.utils.json_to_sheet(unmatchedCompanyData);
      XLSX.utils.book_append_sheet(wb, unmatchedCompanySheet, 'Unmatched Company');
    }

    // Export
    XLSX.writeFile(wb, `GST_Reconciliation_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  return (
    <div className="results-container">
      <div className="results-header">
        <h2>Reconciliation Results</h2>
        <button className="export-btn" onClick={exportToExcel}>
          📥 Export to Excel
        </button>
      </div>

      {/* Search Bar */}
      <div className="search-container">
        <input
          type="text"
          className="search-input"
          placeholder="🔍 Search by party name..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
        {searchTerm && (
          <button className="clear-search" onClick={() => setSearchTerm('')}>
            ✕
          </button>
        )}
      </div>

      <div className="tabs">
        <button
          className={`tab ${activeTab === 'summary' ? 'active' : ''}`}
          onClick={() => setActiveTab('summary')}
        >
          Summary
        </button>
        <button
          className={`tab ${activeTab === 'matched' ? 'active' : ''}`}
          onClick={() => setActiveTab('matched')}
        >
          Perfect Matches ({filteredMatched.length})
        </button>
        <button
          className={`tab ${activeTab === 'partial' ? 'active' : ''}`}
          onClick={() => setActiveTab('partial')}
        >
          Partial Matches ({filteredPartialMatches.length})
        </button>
        <button
          className={`tab ${activeTab === 'unmatchedPortal' ? 'active' : ''}`}
          onClick={() => setActiveTab('unmatchedPortal')}
        >
          Unmatched Portal ({filteredUnmatchedPortal.length})
        </button>
        <button
          className={`tab ${activeTab === 'unmatchedCompany' ? 'active' : ''}`}
          onClick={() => setActiveTab('unmatchedCompany')}
        >
          Unmatched Company ({filteredUnmatchedCompany.length})
        </button>
      </div>

      <div className="tab-content">
        {activeTab === 'summary' && (
          <div className="summary-grid">
            <div className="summary-card">
              <h3>Total Records</h3>
              <div className="summary-stat">
                <div className="stat-item">
                  <span className="stat-label">Portal Records:</span>
                  <span className="stat-value">{results.summary.totalPortalRecords}</span>
                </div>
                <div className="stat-item">
                  <span className="stat-label">Company Records:</span>
                  <span className="stat-value">{results.summary.totalCompanyRecords}</span>
                </div>
              </div>
            </div>

            <div className="summary-card success">
              <h3>Perfect Matches</h3>
              <div className="stat-value large">{results.summary.perfectMatches}</div>
              <p>Entries match perfectly in both files</p>
            </div>

            <div className="summary-card warning">
              <h3>Partial Matches</h3>
              <div className="stat-value large">{results.summary.partialMatches}</div>
              <p>Party name matches but amounts differ</p>
            </div>

            <div className="summary-card error">
              <h3>Unmatched Records</h3>
              <div className="summary-stat">
                <div className="stat-item">
                  <span className="stat-label">Portal Only:</span>
                  <span className="stat-value">{results.summary.unmatchedPortal}</span>
                </div>
                <div className="stat-item">
                  <span className="stat-label">Company Only:</span>
                  <span className="stat-value">{results.summary.unmatchedCompany}</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'matched' && (
          <div className="table-container">
            <table className="results-table">
              <thead>
                <tr>
                  <th rowSpan="2">Party Name</th>
                  <th colSpan="5">Portal Data</th>
                  <th colSpan="5">Company Data</th>
                </tr>
                <tr>
                  <th>Invoice No.</th>
                  <th>Date</th>
                  <th>IGST</th>
                  <th>CGST</th>
                  <th>SGST</th>
                  <th>Vch No.</th>
                  <th>Date</th>
                  <th>IGST</th>
                  <th>CGST</th>
                  <th>SGST</th>
                </tr>
              </thead>
              <tbody>
                {filteredMatched.map((item, index) => (
                  <tr key={index}>
                    <td className="party-name">{item.partyName}</td>
                    <td>{item.portalData?.Invoice_Details || '-'}</td>
                    <td>{item.portalData?.Invoice_Date || '-'}</td>
                    <td>{formatAmount(item.portal.igst)}</td>
                    <td>{formatAmount(item.portal.cgst)}</td>
                    <td>{formatAmount(item.portal.sgst)}</td>
                    <td>{item.companyData?.Vch_No_ || '-'}</td>
                    <td>{item.companyData?.Date || '-'}</td>
                    <td>{formatAmount(item.company.igst)}</td>
                    <td>{formatAmount(item.company.cgst)}</td>
                    <td>{formatAmount(item.company.sgst)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filteredMatched.length === 0 && (
              <div className="no-data">
                {searchTerm ? 'No matches found for your search' : 'No perfect matches found'}
              </div>
            )}
          </div>
        )}

        {activeTab === 'partial' && (
          <div className="table-container">
            <table className="results-table">
              <thead>
                <tr>
                  <th rowSpan="2">Party Name</th>
                  <th colSpan="5">Portal Data</th>
                  <th colSpan="5">Company Data</th>
                  <th colSpan="4">Difference</th>
                </tr>
                <tr>
                  <th>Invoice No.</th>
                  <th>Date</th>
                  <th>IGST</th>
                  <th>CGST</th>
                  <th>SGST</th>
                  <th>Vch No.</th>
                  <th>Date</th>
                  <th>IGST</th>
                  <th>CGST</th>
                  <th>SGST</th>
                  <th>IGST</th>
                  <th>CGST</th>
                  <th>SGST</th>
                  <th>Total</th>
                </tr>
              </thead>
              <tbody>
                {filteredPartialMatches.map((item, index) => (
                  <tr key={index}>
                    <td className="party-name">{item.partyName}</td>
                    <td>{item.portalData?.Invoice_Details || '-'}</td>
                    <td>{item.portalData?.Invoice_Date || '-'}</td>
                    <td>{formatAmount(item.portal.igst)}</td>
                    <td>{formatAmount(item.portal.cgst)}</td>
                    <td>{formatAmount(item.portal.sgst)}</td>
                    <td>{item.companyData?.Vch_No_ || '-'}</td>
                    <td>{item.companyData?.Date || '-'}</td>
                    <td>{formatAmount(item.company.igst)}</td>
                    <td>{formatAmount(item.company.cgst)}</td>
                    <td>{formatAmount(item.company.sgst)}</td>
                    <td className={item.difference.igst !== 0 ? 'difference' : ''}>
                      {formatAmount(item.difference.igst)}
                    </td>
                    <td className={item.difference.cgst !== 0 ? 'difference' : ''}>
                      {formatAmount(item.difference.cgst)}
                    </td>
                    <td className={item.difference.sgst !== 0 ? 'difference' : ''}>
                      {formatAmount(item.difference.sgst)}
                    </td>
                    <td className={item.difference.total !== 0 ? 'difference total' : 'total'}>
                      {formatAmount(item.difference.total)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filteredPartialMatches.length === 0 && (
              <div className="no-data">
                {searchTerm ? 'No matches found for your search' : 'No partial matches found'}
              </div>
            )}
          </div>
        )}

        {activeTab === 'unmatchedPortal' && (
          <div className="table-container">
            <table className="results-table">
              <thead>
                <tr>
                  <th>Party Name</th>
                  <th>Invoice No.</th>
                  <th>Date</th>
                  <th>IGST</th>
                  <th>CGST</th>
                  <th>SGST</th>
                  <th>Total</th>
                </tr>
              </thead>
              <tbody>
                {filteredUnmatchedPortal.map((item, index) => (
                  <tr key={index}>
                    <td className="party-name">{item.partyName}</td>
                    <td>{item.data?.Invoice_Details || '-'}</td>
                    <td>{item.data?.Invoice_Date || '-'}</td>
                    <td>{formatAmount(item.igst)}</td>
                    <td>{formatAmount(item.cgst)}</td>
                    <td>{formatAmount(item.sgst)}</td>
                    <td className="total">{formatAmount(item.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filteredUnmatchedPortal.length === 0 && (
              <div className="no-data">
                {searchTerm ? 'No matches found for your search' : 'All portal records matched!'}
              </div>
            )}
          </div>
        )}

        {activeTab === 'unmatchedCompany' && (
          <div className="table-container">
            <table className="results-table">
              <thead>
                <tr>
                  <th>Party Name</th>
                  <th>Vch No.</th>
                  <th>Date</th>
                  <th>IGST</th>
                  <th>CGST</th>
                  <th>SGST</th>
                  <th>Total</th>
                </tr>
              </thead>
              <tbody>
                {filteredUnmatchedCompany.map((item, index) => (
                  <tr key={index}>
                    <td className="party-name">{item.partyName}</td>
                    <td>{item.data?.Vch_No_ || '-'}</td>
                    <td>{item.data?.Date || '-'}</td>
                    <td>{formatAmount(item.igst)}</td>
                    <td>{formatAmount(item.cgst)}</td>
                    <td>{formatAmount(item.sgst)}</td>
                    <td className="total">{formatAmount(item.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filteredUnmatchedCompany.length === 0 && (
              <div className="no-data">
                {searchTerm ? 'No matches found for your search' : 'All company records matched!'}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default ReconciliationResults;
