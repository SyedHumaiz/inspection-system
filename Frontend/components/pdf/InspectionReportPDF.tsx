import React from 'react';
import { Document, Page, Text, View, StyleSheet, Image } from '@react-pdf/renderer';
import { splitTwo, wrapRemarks, formatPdfDate } from '@/lib/pdfHelpers';
import '@/lib/pdfFonts'; // ensures Font.register is called

export interface ReportData {
  srNo: string;
  contractorName: string;
  clientName: string;
  irNumber: string;
  date: string;
  plotNo: string;
  location: string;
  drawingRef?: string;
  levelStage?: string;
  consultantName: string;
  consultantRep: string;
  consultantCell: string;
  remarks: string;
  signatures: {
    contractor?: string;
    client?: string;
    consultant?: string;
  };
}

const styles = StyleSheet.create({
  page: {
    paddingTop: '10mm',
    paddingLeft: '14mm',
    paddingRight: '14mm',
    paddingBottom: '10mm',
    fontFamily: 'Barlow',
    fontSize: 10,
    position: 'relative',
  },
  watermark: {
    position: 'absolute',
    top: '25%',
    left: '12.5%',
    width: '75%',
    opacity: 0.15,
    zIndex: 0,
  },
  // S1: HEADER
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  logos: {
    flexDirection: 'row',
    gap: 4,
  },
  logo: {
    height: 38,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  srText: {
    fontSize: 10,
    fontWeight: 400,
    marginRight: 5,
  },
  srUnderline: {
    width: 95,
    borderBottomWidth: 1.2,
    borderBottomColor: '#000',
    height: 14,
    textAlign: 'center',
    fontSize: 10,
  },
  
  // S2: TITLE
  titleRow: {
    flexDirection: 'row',
    marginTop: 10,
    marginBottom: 10,
  },
  title1: {
    fontSize: 22,
    letterSpacing: 1.1,
    fontWeight: 900,
  },
  title2: {
    fontSize: 22,
    letterSpacing: 1.1,
    fontWeight: 400,
  },

  // S3: FIELDS
  fieldsContainer: {
    flexDirection: 'row',
    gap: 24,
  },
  col: {
    flex: 1,
    flexDirection: 'column',
    gap: 0,
  },
  fieldRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  fieldLabel: {
    fontWeight: 500,
    fontSize: 10.5,
    marginRight: 5,
  },
  fieldValue: {
    flex: 1,
    borderBottomWidth: 1.2,
    borderBottomColor: '#888',
    height: 14,
    overflow: 'hidden',
    fontSize: 10.5,
    lineHeight: 1,
    whiteSpace: 'nowrap',
  },
  fieldValueFull: {
    width: '100%',
    borderBottomWidth: 1.2,
    borderBottomColor: '#888',
    height: 14,
    overflow: 'hidden',
    fontSize: 10.5,
    lineHeight: 1,
  },
  fieldValueSecondLine: {
    width: '100%',
    borderBottomWidth: 1.2,
    borderBottomColor: '#888',
    height: 14,
    overflow: 'hidden',
    fontSize: 10.5,
    lineHeight: 1,
    marginTop: 14,
  },

  // S4: CONSULTANT ROW
  consultantRow: {
    flexDirection: 'row',
    marginTop: 12,
    marginBottom: 12,
  },
  consultantCol1: {
    flex: 1,
    flexDirection: 'column',
    paddingRight: 8,
  },
  consultantColRest: {
    flex: 1,
    flexDirection: 'column',
    borderLeftWidth: 1,
    borderLeftColor: '#000',
    paddingLeft: 8,
    paddingRight: 8,
  },
  consultantLabel: {
    fontSize: 8.8,
    fontWeight: 500,
    marginBottom: 2,
  },
  consultantUnderline: {
    borderBottomWidth: 1.2,
    borderBottomColor: '#888',
    height: 14,
    width: '100%',
    fontSize: 10,
  },

  // S5: REMARKS
  remarksContainer: {
    marginTop: 10,
  },
  remarksHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: 6,
  },
  remarksTitle: {
    fontWeight: 700,
    fontSize: 10.8,
  },
  remarksSub: {
    fontWeight: 400,
    fontSize: 10.8,
  },
  remarkLine: {
    borderBottomWidth: 1.2,
    borderBottomColor: '#888',
    minHeight: 14,
    fontSize: 10,
    lineHeight: 1.4,
  },

  // S6: SIGNATURES
  signaturesContainer: {
    marginTop: 18,
    flexDirection: 'row',
    gap: 20,
  },
  sigCol: {
    flex: 1,
    alignItems: 'center',
    flexDirection: 'column',
  },
  sigLabel: {
    fontSize: 10,
    fontWeight: 500,
    lineHeight: 1.2,
    textAlign: 'center',
    height: 24,
  },
  sigPlaceholder: {
    marginTop: 8,
    width: '80%',
    borderBottomWidth: 1.2,
    borderBottomColor: '#000',
    height: 16,
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  sigImage: {
    maxHeight: 14,
    objectFit: 'contain',
  }
});

export default function InspectionReportPDF({ report }: { report: ReportData }) {
  // Helpers for text splitting
  const contractorSingle = report.contractorName || '';
  const [location1, location2] = splitTwo(report.location || '', 42, 46);
  const remarkLines = wrapRemarks(report.remarks || '', 90, 9);
  const formattedDate = formatPdfDate(report.date);

  // Use PUBLIC_URL or relative fallback
  const logoSrc = process.env.NEXT_PUBLIC_APP_URL ? `${process.env.NEXT_PUBLIC_APP_URL}/logo.png` : '/logo.png';
  const familySrc = process.env.NEXT_PUBLIC_APP_URL ? `${process.env.NEXT_PUBLIC_APP_URL}/family.png` : '/family.png';
  const watermarkSrc = process.env.NEXT_PUBLIC_APP_URL ? `${process.env.NEXT_PUBLIC_APP_URL}/watermark.png` : '/watermark.png';

  return (
    <Document>
      <Page size={{ width: '210mm', height: '297mm' }} dpi={72} style={styles.page} wrap={false}>
        
        {/* WATERMARK */}
        <Image 
          src={watermarkSrc} 
          style={styles.watermark} 
        />

        {/* SECTION 1: HEADER */}
        <View style={styles.header}>
          <View style={styles.logos}>
            <Image src={logoSrc} style={styles.logo} />
            <Image src={familySrc} style={styles.logo} />
          </View>
          <View style={styles.headerRight}>
            <Text style={styles.srText}>SR. No.</Text>
            <Text style={styles.srUnderline}>{report.srNo}</Text>
          </View>
        </View>

        {/* SECTION 2: TITLE */}
        <View style={styles.titleRow}>
          <Text style={styles.title1}>INSPECTION</Text>
          <Text style={styles.title2}> REPORT</Text>
        </View>

        {/* SECTION 3: FIELDS */}
        <View style={styles.fieldsContainer}>
          {/* Left Column */}
          <View style={styles.col}>
            <View style={styles.fieldRow}>
              <Text style={styles.fieldLabel}>Contractor Name:</Text>
              <Text style={styles.fieldValue}>{contractorSingle}</Text>
            </View>
            <View style={{ height: 6 }} />
            
            <View style={styles.fieldRow}>
              <Text style={styles.fieldLabel}>IR Number:</Text>
              <Text style={styles.fieldValue}>{report.irNumber}</Text>
            </View>
            <View style={{ height: 6 }} />
            
            <View style={styles.fieldRow}>
              <Text style={styles.fieldLabel}>Drawing Ref:</Text>
              <Text style={styles.fieldValue}>{report.drawingRef || ''}</Text>
            </View>
            <View style={{ height: 6 }} />
            
            <View style={styles.fieldRow}>
              <Text style={styles.fieldLabel}>Level / Stage:</Text>
              <Text style={styles.fieldValue}>{report.levelStage || ''}</Text>
            </View>
          </View>

          {/* Right Column */}
          <View style={styles.col}>
            <View style={styles.fieldRow}>
              <Text style={styles.fieldLabel}>Client Name:</Text>
              <Text style={styles.fieldValue}>{report.clientName}</Text>
            </View>
            <View style={{ height: 6 }} />
            
            <View style={styles.fieldRow}>
              <Text style={styles.fieldLabel}>Date:</Text>
              <Text style={styles.fieldValue}>{formattedDate}</Text>
            </View>
            <View style={{ height: 6 }} />
            
            <View style={styles.fieldRow}>
              <Text style={styles.fieldLabel}>Plot No.:</Text>
              <Text style={styles.fieldValue}>{report.plotNo || 'LA-4/1'}</Text>
            </View>
            <View style={{ height: 6 }} />
            
            <View style={styles.fieldRow}>
              <Text style={styles.fieldLabel}>Location:</Text>
              <Text style={styles.fieldValue}>{location1}</Text>
            </View>
            <Text style={styles.fieldValueSecondLine}>{location2}</Text>
          </View>
        </View>

        {/* SECTION 4: CONSULTANT ROW */}
        <View style={styles.consultantRow}>
          <View style={styles.consultantCol1}>
            <Text style={styles.consultantLabel}>Consultant Name</Text>
            <Text style={styles.consultantUnderline}>{report.consultantName}</Text>
          </View>
          <View style={styles.consultantColRest}>
            <Text style={styles.consultantLabel}>Consultant Representative</Text>
            <Text style={styles.consultantUnderline}>{report.consultantRep}</Text>
          </View>
          <View style={styles.consultantColRest}>
            <Text style={styles.consultantLabel}>Consultant Cell No.</Text>
            <Text style={styles.consultantUnderline}>{report.consultantCell}</Text>
          </View>
        </View>

        {/* SECTION 5: REMARKS */}
        <View style={styles.remarksContainer}>
          <View style={styles.remarksHeader}>
            <Text style={styles.remarksTitle}>Remarks</Text>
            <Text style={styles.remarksSub}> (If any/observation)</Text>
          </View>
          {remarkLines.map((line, idx) => (
            <Text key={idx} style={styles.remarkLine}>
              {line}
            </Text>
          ))}
        </View>

        {/* SECTION 6: SIGNATURES */}
        <View style={styles.signaturesContainer}>
          <View style={styles.sigCol}>
            <Text style={styles.sigLabel}>Contractor{'\n'}Representative</Text>
            <View style={styles.sigPlaceholder}>
              {report.signatures?.contractor && (
                <Image src={report.signatures.contractor} style={styles.sigImage} />
              )}
            </View>
          </View>
          <View style={styles.sigCol}>
            <Text style={styles.sigLabel}>Client{'\n'}Representative</Text>
            <View style={styles.sigPlaceholder}>
              {report.signatures?.client && (
                <Image src={report.signatures.client} style={styles.sigImage} />
              )}
            </View>
          </View>
          <View style={styles.sigCol}>
            <Text style={styles.sigLabel}>Consultant{'\n'}Representative</Text>
            <View style={styles.sigPlaceholder}>
              {report.signatures?.consultant && (
                <Image src={report.signatures.consultant} style={styles.sigImage} />
              )}
            </View>
          </View>
        </View>

      </Page>
    </Document>
  );
}
