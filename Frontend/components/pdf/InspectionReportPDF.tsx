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
    paddingTop: '14mm',
    paddingLeft: '16mm',
    paddingRight: '16mm',
    paddingBottom: '10mm',
    fontFamily: 'Barlow',
    fontSize: 13,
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
    gap: 6,
  },
  logo: {
    height: 55,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  srText: {
    fontSize: 13,
    fontWeight: 400,
    marginRight: 6,
  },
  srUnderline: {
    width: 80,
    borderBottomWidth: 2,
    borderBottomColor: '#000',
    height: 18,
    textAlign: 'center',
  },
  
  // S2: TITLE
  titleRow: {
    flexDirection: 'row',
    marginTop: 32,
    marginBottom: 32,
  },
  title1: {
    fontSize: 42,
    letterSpacing: 3,
    fontWeight: 900,
  },
  title2: {
    fontSize: 42,
    letterSpacing: 3,
    fontWeight: 300,
  },

  // S3: FIELDS
  fieldsContainer: {
    flexDirection: 'row',
    gap: 36,
  },
  col: {
    flex: 1,
    flexDirection: 'column',
    gap: 12,
  },
  fieldRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  fieldLabel: {
    fontWeight: 500,
    fontSize: 13,
    marginRight: 6,
  },
  fieldValue: {
    flex: 1,
    borderBottomWidth: 2,
    borderBottomColor: '#888',
    height: 20,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    fontSize: 13,
  },
  fieldValueFull: {
    width: '100%',
    borderBottomWidth: 2,
    borderBottomColor: '#888',
    height: 20,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    fontSize: 13,
  },

  // S4: CONSULTANT ROW
  consultantRow: {
    flexDirection: 'row',
    marginTop: 25,
    marginBottom: 10,
  },
  consultantCol1: {
    flex: 1,
    flexDirection: 'column',
    paddingRight: 12,
  },
  consultantColRest: {
    flex: 1,
    flexDirection: 'column',
    borderLeftWidth: 1,
    borderLeftColor: '#000',
    paddingLeft: 12,
    paddingRight: 12,
  },
  consultantLabel: {
    fontSize: 15,
    fontWeight: 500,
    marginBottom: 4,
  },
  consultantUnderline: {
    borderBottomWidth: 2,
    borderBottomColor: '#888',
    height: 20,
    width: '100%',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },

  // S5: REMARKS
  remarksContainer: {
    marginTop: 10,
  },
  remarksHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: 10,
  },
  remarksTitle: {
    fontWeight: 700,
    fontSize: 20,
  },
  remarksSub: {
    fontWeight: 400,
    fontSize: 20,
  },
  remarkLine: {
    borderBottomWidth: 2,
    borderBottomColor: '#888',
    height: 22,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    fontSize: 13,
    lineHeight: 1.69,
    marginBottom: 16,
  },

  // S6: SIGNATURES
  signaturesContainer: {
    marginTop: 60,
    paddingTop: 20,
    flexDirection: 'row',
    gap: 28,
  },
  sigCol: {
    flex: 1,
    alignItems: 'center',
    flexDirection: 'column',
  },
  sigLabel: {
    fontSize: 18,
    fontWeight: 500,
    lineHeight: 1.4,
    textAlign: 'center',
    height: 50,
  },
  sigPlaceholder: {
    marginTop: 5,
    width: '80%',
    borderBottomWidth: 2,
    borderBottomColor: '#000',
    height: 45,
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  sigImage: {
    maxHeight: 40,
    objectFit: 'contain',
  }
});

export default function InspectionReportPDF({ report }: { report: ReportData }) {
  // Helpers for text splitting
  const [contractor1, contractor2] = splitTwo(report.contractorName || '', 32, 48);
  const [location1, location2] = splitTwo(report.location || '', 42, 46);
  const remarkLines = wrapRemarks(report.remarks || '', 90, 9);
  const formattedDate = formatPdfDate(report.date);

  // Use PUBLIC_URL or relative fallback
  const logoSrc = process.env.NEXT_PUBLIC_APP_URL ? `${process.env.NEXT_PUBLIC_APP_URL}/logo.png` : '/logo.png';
  const familySrc = process.env.NEXT_PUBLIC_APP_URL ? `${process.env.NEXT_PUBLIC_APP_URL}/family.png` : '/family.png';
  const watermarkSrc = process.env.NEXT_PUBLIC_APP_URL ? `${process.env.NEXT_PUBLIC_APP_URL}/watermark.png` : '/watermark.png';

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        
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
              <Text style={styles.fieldValue}>{report.contractorName}</Text>
            </View>
            <View style={{ height: 12 }} />
            
            <View style={styles.fieldRow}>
              <Text style={styles.fieldLabel}>IR Number:</Text>
              <Text style={styles.fieldValue}>{report.irNumber}</Text>
            </View>
            <View style={{ height: 12 }} />
            
            <View style={styles.fieldRow}>
              <Text style={styles.fieldLabel}>Drawing Ref:</Text>
              <Text style={styles.fieldValue}>{report.drawingRef || ''}</Text>
            </View>
            <View style={{ height: 12 }} />
            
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
            <View style={{ height: 12 }} />
            
            <View style={styles.fieldRow}>
              <Text style={styles.fieldLabel}>Date:</Text>
              <Text style={styles.fieldValue}>{formattedDate}</Text>
            </View>
            <View style={{ height: 12 }} />
            
            <View style={styles.fieldRow}>
              <Text style={styles.fieldLabel}>Plot No.:</Text>
              <Text style={styles.fieldValue}>{report.plotNo || 'LA-4/1'}</Text>
            </View>
            <View style={{ height: 12 }} />
            
            <View style={styles.fieldRow}>
              <Text style={styles.fieldLabel}>Location:</Text>
              <Text style={styles.fieldValue}>{location1}</Text>
            </View>
            <View style={styles.fieldRow}>
              <Text style={styles.fieldValueFull}>{location2}</Text>
            </View>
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
