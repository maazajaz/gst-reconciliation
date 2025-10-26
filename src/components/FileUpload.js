import React, { useRef } from 'react';
import * as XLSX from 'xlsx';
import './FileUpload.css';

// Configuration for header detection
const GSTR2B_HEADER_KEYS_ROW_1 = ['GSTIN of supplier', 'Trade/Legal name'];
const GSTR2B_HEADER_KEYS_ROW_2 = ['Invoice number', 'Invoice Date'];
const BOOKS_HEADER_KEYS = ['PARTY', 'Vch No.', 'Date'];

// Helper function to convert Excel serial date to readable date
const excelDateToJSDate = (serial) => {
  // If already a string or not a number, return as-is
  if (typeof serial === 'string') return serial;
  if (typeof serial !== 'number' || serial < 1) return serial;
  
  // Excel dates are stored as serial numbers (days since Jan 1, 1900)
  // Excel incorrectly treats 1900 as a leap year, so we need to adjust
  const excelEpoch = new Date(1899, 11, 30); // Dec 30, 1899
  const daysOffset = serial;
  const jsDate = new Date(excelEpoch.getTime() + daysOffset * 24 * 60 * 60 * 1000);
  
  // Format as DD/MM/YYYY
  const day = String(jsDate.getDate()).padStart(2, '0');
  const month = String(jsDate.getMonth() + 1).padStart(2, '0');
  const year = jsDate.getFullYear();
  
  return `${day}/${month}/${year}`;
};

// Helper function to clean headers
const cleanHeader = (header) => {
  if (typeof header !== 'string') {
    return `_unknown_col_${Math.random().toString(36).substring(2, 7)}`;
  }
  return header
    .trim()
    .replace(/ \(₹\)/g, '')
    .replace(/[\/.\s-]/g, '_')
    .replace(/[^a-zA-Z0-9_]/g, '')
    .replace(/_+/g, '_');
};

// Convert rows to objects
const convertRowsToObjects = (rows, headers) => {
  const cleanedHeaders = headers.map(cleanHeader);
  
  // Identify date column indices (check BEFORE cleaning)
  const dateColumnIndices = headers.reduce((acc, header, idx) => {
    const headerLower = (typeof header === 'string' ? header.toLowerCase() : '');
    if (headerLower.includes('date')) {
      acc.push(idx);
      console.log(`Found date column at index ${idx}: "${header}"`);
    }
    return acc;
  }, []);
  
  console.log('Date column indices:', dateColumnIndices);
  
  return rows
    .map((row, r_idx) => {
      if (row.length === 0 || row.every(cell => cell === '' || cell === null)) {
        return null;
      }
      
      const obj = {};
      cleanedHeaders.forEach((header, h_idx) => {
        if (header) {
          let value = row[h_idx];
          
          // Convert Excel serial dates to readable format
          if (dateColumnIndices.includes(h_idx) && typeof value === 'number' && value > 1) {
            console.log(`Converting date at column ${h_idx}: ${value} -> ${excelDateToJSDate(value)}`);
            value = excelDateToJSDate(value);
          }
          
          obj[header] = value;
        }
      });
      
      obj.id = `row_${r_idx}_${Math.random().toString(36).substring(2, 9)}`;
      return obj;
    })
    .filter(Boolean);
};

// Find row index containing keys
const findRowIndex = (rows, keys) => {
  return rows.findIndex(row => 
    keys.every(key => 
      row.some(cell => typeof cell === 'string' && cell.trim() === key)
    )
  );
};

// Find first non-empty row after index
const findDataStartIndex = (rows, startIndex) => {
  return rows.findIndex((row, i) => 
    i > startIndex && row.some(cell => cell !== '' && cell !== null)
  );
};

const FileUpload = ({ title, description, onDataLoaded, data }) => {
  const fileInputRef = useRef(null);

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const binaryStr = event.target.result;
        const workbook = XLSX.read(binaryStr, { type: 'binary' });
        
        // Look for B2B sheet
        let sheetName = 'B2B';
        const availableSheets = workbook.SheetNames;
        const b2bSheet = availableSheets.find(name => 
          name.toLowerCase() === 'b2b' || 
          name.toLowerCase().includes('b2b')
        );
        
        if (b2bSheet) {
          sheetName = b2bSheet;
        } else {
          console.warn(`B2B sheet not found. Available sheets: ${availableSheets.join(', ')}`);
          console.warn(`Using first sheet: ${availableSheets[0]}`);
          sheetName = availableSheets[0];
        }
        
        console.log(`Reading sheet: ${sheetName}`);
        const worksheet = workbook.Sheets[sheetName];
        
        // Convert entire sheet to array of arrays
        // Use raw: false and dateNF to keep dates as serial numbers so we can convert them properly
        const rows = XLSX.utils.sheet_to_json(worksheet, { 
          header: 1, 
          defval: '',
          raw: true  // Keep raw values including date serial numbers
        });
        
        if (rows.length === 0) {
          throw new Error("Sheet is empty.");
        }

        let jsonData = [];
        let headers = [];
        let dataStartIndex = -1;

        // Detect file type from title
        if (title.includes('Portal')) {
          // GSTR-2B Portal Logic
          const headerRow1Index = findRowIndex(rows, GSTR2B_HEADER_KEYS_ROW_1);
          const headerRow2Index = findRowIndex(rows, GSTR2B_HEADER_KEYS_ROW_2);

          if (headerRow1Index === -1 || headerRow2Index === -1) {
            throw new Error(`Could not find GSTR-2B headers.`);
          }

          const headerRow1 = rows[headerRow1Index];
          const headerRow2 = rows[headerRow2Index];

          // Combine headers
          headers = headerRow1.map((h1, i) => {
            const cell1 = (typeof h1 === 'string') ? h1.trim() : '';
            const cell2 = (typeof headerRow2[i] === 'string') ? headerRow2[i].trim() : '';
            return cell1 || cell2;
          });

          dataStartIndex = findDataStartIndex(rows, headerRow2Index);
        } else {
          // Company Books Logic
          const headerRowIndex = findRowIndex(rows, BOOKS_HEADER_KEYS);

          if (headerRowIndex === -1) {
            throw new Error(`Could not find Books header row.`);
          }

          headers = rows[headerRowIndex].map(h => (typeof h === 'string' ? h.trim() : ''));
          dataStartIndex = findDataStartIndex(rows, headerRowIndex);
        }
        
        if (dataStartIndex === -1) {
          throw new Error("No data found after headers.");
        }

        const dataRows = rows.slice(dataStartIndex);
        jsonData = convertRowsToObjects(dataRows, headers);
        
        console.log(`Processed ${title}:`, jsonData);
        console.log('Headers before cleaning:', headers);
        console.log('Column names:', Object.keys(jsonData[0] || {}));
        console.log('Sample date values (first 3 rows):', jsonData.slice(0, 3).map(row => ({
          Date: row.Date,
          Invoice_Date: row.Invoice_Date,
          dateType: typeof (row.Date || row.Invoice_Date)
        })));

        onDataLoaded({
          fileName: file.name,
          sheetName: sheetName,
          data: jsonData,
          rowCount: jsonData.length
        });
      } catch (error) {
        alert('Error reading file: ' + error.message);
        console.error(error);
      }
    };
    reader.readAsBinaryString(file);
  };

  const handleClick = () => {
    fileInputRef.current.click();
  };

  const handleRemove = () => {
    onDataLoaded(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="file-upload-card">
      <h3>{title}</h3>
      <p className="description">{description}</p>
      
      <input
        ref={fileInputRef}
        type="file"
        accept=".xlsx, .xls"
        onChange={handleFileUpload}
        style={{ display: 'none' }}
      />

      {!data ? (
        <button className="upload-btn" onClick={handleClick}>
          <span className="upload-icon">📁</span>
          Choose Excel File
        </button>
      ) : (
        <div className="file-info">
          <div className="file-details">
            <span className="file-icon">✅</span>
            <div>
              <p className="file-name">{data.fileName}</p>
              <p className="file-stats">Sheet: {data.sheetName} • {data.rowCount} records</p>
            </div>
          </div>
          <button className="remove-btn" onClick={handleRemove}>
            Remove
          </button>
        </div>
      )}
    </div>
  );
};

export default FileUpload;
