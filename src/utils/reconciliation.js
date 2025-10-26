// Utility function to normalize party names for comparison
export const normalizePartyName = (name) => {
  if (!name) return '';
  return name
    .toString()
    .toUpperCase()
    .trim()
    .replace(/\bAND\b/g, '') // Remove word "AND"
    .replace(/\bCORPORATION\b/g, 'CORP') // Normalize CORPORATION to CORP
    .replace(/\bPRIVATE\b/g, 'PVT') // Normalize PRIVATE to PVT
    .replace(/\bLIMITED\b/g, 'LTD') // Normalize LIMITED to LTD
    .replace(/\bENTERPRISES\b/g, 'ENTERP') // Normalize ENTERPRISES
    .replace(/\s+/g, ' ') // Normalize multiple spaces to single space
    .replace(/[.,&\-_]/g, '') // Remove dots, commas, ampersands, hyphens, underscores
    .replace(/\s/g, ''); // Remove all spaces for final comparison
};

// Calculate string similarity (Levenshtein distance based)
const calculateSimilarity = (str1, str2) => {
  if (!str1 || !str2) return 0;
  
  const s1 = str1.toLowerCase();
  const s2 = str2.toLowerCase();
  
  // Exact match
  if (s1 === s2) return 100;
  
  // Check if one contains the other
  if (s1.includes(s2) || s2.includes(s1)) return 95;
  
  // Calculate Levenshtein distance
  const longer = s1.length > s2.length ? s1 : s2;
  const shorter = s1.length > s2.length ? s2 : s1;
  
  if (longer.length === 0) return 100;
  
  const editDistance = levenshteinDistance(longer, shorter);
  const similarity = ((longer.length - editDistance) / longer.length) * 100;
  
  return similarity;
};

// Levenshtein distance algorithm
const levenshteinDistance = (str1, str2) => {
  const matrix = [];
  
  for (let i = 0; i <= str2.length; i++) {
    matrix[i] = [i];
  }
  
  for (let j = 0; j <= str1.length; j++) {
    matrix[0][j] = j;
  }
  
  for (let i = 1; i <= str2.length; i++) {
    for (let j = 1; j <= str1.length; j++) {
      if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j] + 1
        );
      }
    }
  }
  
  return matrix[str2.length][str1.length];
};

// Check if two party names are similar - SMART fuzzy matching
// Only matches for minor variations like spelling, spacing, punctuation
const arePartiesSimilar = (name1, name2) => {
  if (!name1 || !name2) return false;
  
  // First check: exact match after normalization
  const normalized1 = normalizePartyName(name1);
  const normalized2 = normalizePartyName(name2);
  
  if (normalized1 === normalized2) {
    return true;
  }
  
  // Second check: Must be very similar length (within 20%)
  const lengthDiff = Math.abs(normalized1.length - normalized2.length);
  const maxLength = Math.max(normalized1.length, normalized2.length);
  
  if (lengthDiff / maxLength > 0.2) {
    return false; // Too different in length
  }
  
  // Third check: Calculate edit distance (Levenshtein)
  const distance = levenshteinDistance(normalized1, normalized2);
  
  // Allow only 1-2 character differences for names
  // This handles: ZOHAN vs ZOHAAN, BM vs B M, etc.
  if (normalized1.length > 10 && distance <= 2) {
    return true;
  } else if (normalized1.length <= 10 && distance <= 1) {
    return true;
  }
  
  return false;
};

// Utility function to parse numeric values
export const parseAmount = (value) => {
  if (value === null || value === undefined || value === '') return 0;
  const parsed = parseFloat(value.toString().replace(/[^0-9.-]/g, ''));
  return isNaN(parsed) ? 0 : parsed;
};

// Get total tax from a row
const getTax = (row, isPortal = false) => {
  if (isPortal) {
    // GSTR-2B uses these column names (after cleaning by FileUpload)
    // Tax_Amount is actually IGST (Integrated Tax)
    const igst = parseAmount(row.Tax_Amount);
    const cgst = parseAmount(row.Central_Tax);
    const sgst = parseAmount(row.State_UT_Tax);
    
    return igst + cgst + sgst;
  } else {
    // Books uses these column names
    const igst = parseAmount(row.IGST);
    const cgst = parseAmount(row.CGST);
    const sgst = parseAmount(row.SGST);
    return igst + cgst + sgst;
  }
};

// Get party name from row
const getPartyName = (row, isPortal = false) => {
  if (isPortal) {
    return normalizePartyName(row.Trade_Legal_name);
  } else {
    return normalizePartyName(row.PARTY);
  }
};

// Main reconciliation function
export const performReconciliation = (gstPortalData, companyData) => {
  console.log("Starting reconciliation based on Party Name + Tax Amount...");
  
  const portalRecords = gstPortalData.data;
  const companyRecords = companyData.data;
  
  // Debug: Show available columns
  console.log('Portal columns:', Object.keys(portalRecords[0] || {}));
  console.log('Company columns:', Object.keys(companyRecords[0] || {}));
  console.log('First portal record:', portalRecords[0]);

  const matched = [];
  const unmatchedPortal = [];
  const unmatchedCompany = [];
  const partialMatches = [];
  
  const taxTolerance = 2.0; // Allow +/- 2 rupee difference (to handle decimal/rounding issues)

  // Create a Map of company data for efficient lookup
  // Key: Party Name
  // Value: Array of row objects
  const companyMap = new Map();
  companyRecords.forEach(row => {
    const key = getPartyName(row, false);
    if (!companyMap.has(key)) {
      companyMap.set(key, []);
    }
    companyMap.get(key).push({ 
      ...row, 
      tax: getTax(row, false), 
      used: false 
    });
  });

  console.log('Company Map created with', companyMap.size, 'unique parties');

  // Process each portal record
  portalRecords.forEach((portalRecord) => {
    const portalParty = getPartyName(portalRecord, true);
    const portalPartyOriginal = portalRecord.Trade_Legal_name;
    const portalTax = getTax(portalRecord, true);
    
    let matchingCompanyEntries = companyMap.get(portalParty);
    
    // If exact match not found, try smart fuzzy matching
    if (!matchingCompanyEntries) {
      for (const [companyPartyKey, entries] of companyMap.entries()) {
        const companyPartyOriginal = entries[0]?.PARTY;
        if (arePartiesSimilar(portalPartyOriginal, companyPartyOriginal)) {
          console.log(`Smart match found: "${portalPartyOriginal}" ≈ "${companyPartyOriginal}"`);
          matchingCompanyEntries = entries;
          break;
        }
      }
    }

    if (matchingCompanyEntries) {
      // Found party, now find first unused entry with matching tax
      const matchingCompanyEntry = matchingCompanyEntries.find(
        entry => !entry.used && Math.abs(portalTax - entry.tax) <= taxTolerance
      );

      if (matchingCompanyEntry) {
        // Perfect Match (Party + Tax)
        matched.push({
          portalData: portalRecord,
          companyData: matchingCompanyEntry,
          partyName: portalRecord.Trade_Legal_name,
          portal: {
            igst: parseAmount(portalRecord.Tax_Amount),
            cgst: parseAmount(portalRecord.Central_Tax),
            sgst: parseAmount(portalRecord.State_UT_Tax),
            total: portalTax
          },
          company: {
            igst: parseAmount(matchingCompanyEntry.IGST),
            cgst: parseAmount(matchingCompanyEntry.CGST),
            sgst: parseAmount(matchingCompanyEntry.SGST),
            total: matchingCompanyEntry.tax
          },
          difference: {
            igst: parseAmount(portalRecord.Tax_Amount) - parseAmount(matchingCompanyEntry.IGST),
            cgst: parseAmount(portalRecord.Central_Tax) - parseAmount(matchingCompanyEntry.CGST),
            sgst: parseAmount(portalRecord.State_UT_Tax) - parseAmount(matchingCompanyEntry.SGST),
            total: portalTax - matchingCompanyEntry.tax
          }
        });
        matchingCompanyEntry.used = true;
      } else {
        // Party found but no unused entry with matching tax
        unmatchedPortal.push({
          data: portalRecord,
          partyName: portalRecord.Trade_Legal_name,
          igst: parseAmount(portalRecord.Tax_Amount),
          cgst: parseAmount(portalRecord.Central_Tax),
          sgst: parseAmount(portalRecord.State_UT_Tax),
          total: portalTax
        });
      }
    } else {
      // Party not found in company records
      unmatchedPortal.push({
        data: portalRecord,
        partyName: portalRecord.Trade_Legal_name,
        igst: parseAmount(portalRecord.Tax_Amount),
        cgst: parseAmount(portalRecord.Central_Tax),
        sgst: parseAmount(portalRecord.State_UT_Tax),
        total: portalTax
      });
    }
  });

  // Find leftover items in company records
  companyMap.forEach(entries => {
    entries.forEach(companyEntry => {
      if (!companyEntry.used) {
        unmatchedCompany.push({
          data: companyEntry,
          partyName: companyEntry.PARTY,
          igst: parseAmount(companyEntry.IGST),
          cgst: parseAmount(companyEntry.CGST),
          sgst: parseAmount(companyEntry.SGST),
          total: companyEntry.tax
        });
      }
    });
  });

  console.log("Reconciliation complete:", {
    matched: matched.length,
    unmatchedPortal: unmatchedPortal.length,
    unmatchedCompany: unmatchedCompany.length
  });

  return {
    matched,
    partialMatches, // Empty for now
    unmatchedPortal,
    unmatchedCompany,
    summary: {
      totalPortalRecords: portalRecords.length,
      totalCompanyRecords: companyRecords.length,
      perfectMatches: matched.length,
      partialMatches: 0,
      unmatchedPortal: unmatchedPortal.length,
      unmatchedCompany: unmatchedCompany.length
    }
  };
};
