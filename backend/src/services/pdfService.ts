export interface CertificateOptions {
  type: 'winner' | 'runner' | 'volunteer' | 'organizer';
  recipientName: string;
  subText?: string;
  dateString?: string;
}

export function generateCertificatePDF(options: CertificateOptions): Promise<Buffer> {
  return new Promise((resolve) => {
    // Generate a beautiful mock text certificate buffer
    const name = options.recipientName.toUpperCase();
    const date = options.dateString || new Date().toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });

    let titleText = 'CERTIFICATE OF CONGRATULATIONS';
    let bodyText = '';

    switch (options.type) {
      case 'winner':
        titleText = 'CHAMPIONSHIP CERTIFICATE';
        bodyText = `This is proudly presented to Captain ${name} and the squad of the winning team for displaying supreme sportsmanship, tactical auction selection, and unmatched gameplay in the Hostel Premier League 2026.`;
        break;
      case 'runner':
        titleText = 'RUNNER-UP CERTIFICATE';
        bodyText = `This is proudly presented to Captain ${name} and the squad for their outstanding strategy, competitive spirit, and remarkable display of talent as the Runner-up team in the Hostel Premier League 2026.`;
        break;
      case 'volunteer':
        titleText = 'CERTIFICATE OF APPRECIATION';
        bodyText = `This certificate is awarded to ${name} in recognition of their invaluable service, dedication, and tireless efforts as a Volunteer, contributing to the seamless execution of the HPL Mega Auction 2026.`;
        break;
      case 'organizer':
        titleText = 'ORGANIZER CERTIFICATE';
        bodyText = `This is awarded to ${name} with deep gratitude for their outstanding leadership, structural organization, and management in planning and coordinating the Hostel Premier League Mega Auction 2026.`;
        break;
    }

    const certificateContent = `
================================================================================
                           HOSTEL PREMIER LEAGUE
                             MEGA AUCTION 2026
================================================================================
                      ${titleText}
                      
This certificate is proudly awarded to:
${name}

${bodyText}

Date: ${date}                              sports Secretary: HPL Committee
================================================================================
    `;

    resolve(Buffer.from(certificateContent, 'utf-8'));
  });
}
