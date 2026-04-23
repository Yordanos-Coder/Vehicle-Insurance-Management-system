import EmailService from '../services/EmailService.js';

export const submitContactForm = async (req, res) => {
  try {
    const { name, email, phone, subject, category, message, priority } = req.body;

    // Validate required fields
    if (!name || !email || !subject || !message) {
      return res.status(400).json({
        success: false,
        message: 'Please fill in all required fields (name, email, subject, message)'
      });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address'
      });
    }

    // Create email content for admin notification
    const adminEmailSubject = `New Contact Form Submission: ${subject}`;
    const adminEmailHtml = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>New Contact Form Submission</title>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #2563eb; color: white; padding: 20px; text-align: center; }
          .content { padding: 30px 20px; background: #f9fafb; }
          .field { margin-bottom: 15px; }
          .label { font-weight: bold; color: #374151; }
          .value { background: #e5e7eb; padding: 8px; border-radius: 4px; margin-top: 5px; }
          .priority-high { background: #fef2f2; border-left: 4px solid #dc2626; }
          .priority-medium { background: #fffbeb; border-left: 4px solid #f59e0b; }
          .priority-low { background: #f0fdf4; border-left: 4px solid #10b981; }
          .footer { padding: 20px; text-align: center; font-size: 12px; color: #666; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>VIMS - New Contact Form Submission</h1>
          </div>
          <div class="content">
            <div class="field">
              <div class="label">From:</div>
              <div class="value">${name} (${email})</div>
            </div>
            
            ${phone ? `
            <div class="field">
              <div class="label">Phone:</div>
              <div class="value">${phone}</div>
            </div>
            ` : ''}
            
            <div class="field">
              <div class="label">Subject:</div>
              <div class="value">${subject}</div>
            </div>
            
            ${category ? `
            <div class="field">
              <div class="label">Category:</div>
              <div class="value">${category}</div>
            </div>
            ` : ''}
            
            <div class="field">
              <div class="label">Priority:</div>
              <div class="value priority-${priority || 'medium'}">${(priority || 'medium').toUpperCase()}</div>
            </div>
            
            <div class="field">
              <div class="label">Message:</div>
              <div class="value" style="white-space: pre-wrap;">${message}</div>
            </div>
            
            <div class="field">
              <div class="label">Submitted:</div>
              <div class="value">${new Date().toLocaleString()}</div>
            </div>
          </div>
          <div class="footer">
            <p>© 2024 VIMS - Vehicle Insurance Management System</p>
            <p>Please respond to this inquiry promptly.</p>
          </div>
        </div>
      </body>
      </html>
    `;

    const adminEmailText = `
      VIMS - New Contact Form Submission
      
      From: ${name} (${email})
      ${phone ? `Phone: ${phone}` : ''}
      Subject: ${subject}
      ${category ? `Category: ${category}` : ''}
      Priority: ${(priority || 'medium').toUpperCase()}
      
      Message:
      ${message}
      
      Submitted: ${new Date().toLocaleString()}
      
      © 2024 VIMS - Vehicle Insurance Management System
      Please respond to this inquiry promptly.
    `;

    // Send email to admin
    const adminEmail = process.env.ADMIN_EMAIL || 'yordanosenawgaw@gmail.com';
    const emailResult = await EmailService.sendEmail(
      adminEmail,
      adminEmailSubject,
      adminEmailHtml
    );

    // Create confirmation email for user
    const userEmailSubject = `Thank you for contacting VIMS - We've received your message`;
    const userEmailHtml = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>Contact Form Confirmation</title>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #2563eb; color: white; padding: 20px; text-align: center; }
          .content { padding: 30px 20px; background: #f9fafb; }
          .highlight { background: #dbeafe; padding: 15px; border-radius: 8px; margin: 20px 0; }
          .contact-info { background: #e5e7eb; padding: 15px; border-radius: 8px; margin: 20px 0; }
          .footer { padding: 20px; text-align: center; font-size: 12px; color: #666; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>Thank You for Contacting VIMS</h1>
          </div>
          <div class="content">
            <h2>Hello ${name},</h2>
            <p>Thank you for reaching out to us. We have successfully received your message and will respond as soon as possible.</p>
            
            <div class="highlight">
              <h3>Your Message Details:</h3>
              <p><strong>Subject:</strong> ${subject}</p>
              ${category ? `<p><strong>Category:</strong> ${category}</p>` : ''}
              <p><strong>Priority:</strong> ${(priority || 'medium').toUpperCase()}</p>
              <p><strong>Submitted:</strong> ${new Date().toLocaleString()}</p>
            </div>
            
            <p>Our team typically responds within 24 hours during business hours. For urgent matters, please don't hesitate to call us directly.</p>
            
            <div class="contact-info">
              <h3>Contact Information:</h3>
              <p><strong>Phone:</strong> +251-9-24-726177</p>
              <p><strong>WhatsApp:</strong> +251-92-472-6177</p>
              <p><strong>Email:</strong> yordanosenawgaw@gmail.com</p>
              <p><strong>Office Hours:</strong> Mon-Fri 8AM-6PM, Sat 9AM-4PM</p>
            </div>
            
            <p>Thank you for choosing VIMS for your vehicle insurance needs.</p>
          </div>
          <div class="footer">
            <p>© 2024 VIMS - Vehicle Insurance Management System</p>
            <p>Bole Road, Addis Ababa, Ethiopia</p>
          </div>
        </div>
      </body>
      </html>
    `;

    const userEmailText = `
      Thank You for Contacting VIMS
      
      Hello ${name},
      
      Thank you for reaching out to us. We have successfully received your message and will respond as soon as possible.
      
      Your Message Details:
      Subject: ${subject}
      ${category ? `Category: ${category}` : ''}
      Priority: ${(priority || 'medium').toUpperCase()}
      Submitted: ${new Date().toLocaleString()}
      
      Our team typically responds within 24 hours during business hours. For urgent matters, please don't hesitate to call us directly.
      
      Contact Information:
      Phone: +251-9-24-726177
      WhatsApp: +251-92-472-6177
      Email: yordanosenawgaw@gmail.com
      Office Hours: Mon-Fri 8AM-6PM, Sat 9AM-4PM
      
      Thank you for choosing VIMS for your vehicle insurance needs.
      
      © 2024 VIMS - Vehicle Insurance Management System
      Bole Road, Addis Ababa, Ethiopia
    `;

    // Send confirmation email to user
    await EmailService.sendEmail(
      email,
      userEmailSubject,
      userEmailHtml
    );

    // Log the contact form submission
    console.log('📧 Contact form submitted:', {
      name,
      email,
      phone,
      subject,
      category,
      priority,
      timestamp: new Date().toISOString()
    });

    res.status(200).json({
      success: true,
      message: 'Your message has been sent successfully! We will respond within 24 hours.',
      data: {
        submittedAt: new Date().toISOString(),
        emailSent: emailResult.success,
        responseTime: '24 hours'
      }
    });

  } catch (error) {
    console.error('Contact form submission error:', error);
    
    res.status(500).json({
      success: false,
      message: 'Failed to send your message. Please try again or contact us directly.',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};