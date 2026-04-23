import React from 'react';
import PolicyList from '../components/PolicyList';
import { useAuth } from '../../contexts/AuthContext';

const Policies = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin' || user?.role === 'agent';

  return (
    <div>
      <title>Terms & Conditions | Insurance System</title>
      
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <section className="mb-8 bg-white p-6 rounded shadow-sm">
            <h2 className="text-2xl font-semibold mb-4">Terms & Conditions — Vehicle Insurance</h2>
            <div className="flex gap-4 items-start mb-4">
              <nav className="w-56 text-sm sticky top-20 hidden md:block">
                <ul className="list-none space-y-2 text-blue-600">
                  <li><a href="#introduction">Introduction</a></li>
                  <li><a href="#definitions">Definitions</a></li>
                  <li><a href="#coverage">Coverage Types</a></li>
                  <li><a href="#exclusions">Exclusions</a></li>
                  <li><a href="#insured-obligations">Insured Obligations</a></li>
                  <li><a href="#claims">Claims Process</a></li>
                  <li><a href="#premiums">Premiums & Payment</a></li>
                  <li><a href="#cancellation">Cancellation & Renewal</a></li>
                  <li><a href="#privacy">Data Protection</a></li>
                  <li><a href="#law">Governing Law</a></li>
                </ul>
              </nav>

              <div className="prose max-w-none text-sm text-gray-700">
                <section id="introduction">
                  <h3>Introduction</h3>
                  <p>These Terms & Conditions set out the general terms that govern the supply of vehicle insurance products through this platform. They explain rights and obligations of the <strong>Insurer</strong> and the <strong>Policyholder</strong>. The formal insurance contract is the policy document issued by the insurer together with any endorsements, schedules and certificates (the "Policy").</p>
                </section>

                <section id="definitions">
                  <h3>Definitions</h3>
                  <ul>
                    <li><strong>Insurer</strong>: the insurance company providing the Policy.</li>
                    <li><strong>Policyholder</strong>: the person or entity who purchases and is named on the Policy.</li>
                    <li><strong>Vehicle</strong>: the motor vehicle described in the Policy schedule.</li>
                    <li><strong>Premium</strong>: the consideration payable for insurance cover.</li>
                    <li><strong>Endorsement</strong>: a written change to the Policy.</li>
                  </ul>
                </section>

                <section id="coverage">
                  <h3>Coverage Types</h3>
                  <p>Available policy types include (but are not limited to):</p>
                  <ul>
                    <li><strong>Comprehensive:</strong> provides cover for accidental damage to your vehicle, third-party liability, and specified additional benefits where listed.</li>
                    <li><strong>Third-Party Only:</strong> covers liability to third parties for loss or injury but does not cover damage to your vehicle.</li>
                    <li><strong>Third-Party, Fire & Theft:</strong> third-party liability plus cover for fire damage and theft of the insured vehicle.</li>
                  </ul>
                  <p>Each policy has limits, deductibles and optional endorsements which are set out in the Policy schedule.</p>
                </section>

                <section id="exclusions">
                  <h3>Exclusions</h3>
                  <p>Unless expressly stated, the policy does not cover loss or damage arising from:</p>
                  <ul>
                    <li>Intentional or fraudulent acts by the insured or any person acting with the insured's consent.</li>
                    <li>Use of the vehicle for illegal activity or during the commission of a crime.</li>
                    <li>Racing, speed trials, or professional motor sport.</li>
                    <li>Wear and tear, gradual deterioration, mechanical or electrical breakdown.</li>
                    <li>Loss where the vehicle is driven by a person not authorized by the Policyholder where such driving is contrary to the terms of the Policy.</li>
                    <li>Loss arising while the vehicle is used for hire or reward unless specifically agreed and endorsed.</li>
                  </ul>
                </section>

                <section id="insured-obligations">
                  <h3>Insured Obligations</h3>
                  <ol>
                    <li><strong>Duty of Disclosure:</strong> The applicant must disclose all material facts known to them which would influence acceptance or terms of cover. Failure to disclose may render the Policy void.</li>
                    <li><strong>Care of Vehicle:</strong> The vehicle must be maintained in a roadworthy condition and reasonable precautions must be taken to prevent loss or damage.</li>
                    <li><strong>Driver Requirements:</strong> Only drivers meeting age and licensing conditions set out in the Policy may operate the vehicle.</li>
                    <li><strong>Notification:</strong> Notify the insurer promptly of any incident or circumstance which may give rise to a claim.</li>
                  </ol>
                </section>

                <section id="claims">
                  <h3>Claims Process</h3>
                  <p>To make a claim:</p>
                  <ul>
                    <li>Notify the insurer as soon as reasonably practicable and within any time limits specified in the Policy.</li>
                    <li>Provide truthful and complete information and cooperate with any investigations and surveys.</li>
                    <li>Submit all documentation requested (police report, photographs, repair estimates, photographs of damage, proof of ownership).</li>
                    <li>Do not admit liability or make any offer of settlement without insurer consent.</li>
                  </ul>
                  <p>Insurers may appoint loss adjusters and will arrange vehicle inspection to verify the claim.</p>
                </section>

                <section id="premiums">
                  <h3>Premiums & Payment</h3>
                  <p>Premiums are due in full or as agreed by installments on the dates shown in the Policy schedule. Non-payment may result in suspension or cancellation of cover. The insurer may adjust premium on renewal to reflect claims experience and risk changes.</p>
                </section>

                <section id="cancellation">
                  <h3>Cancellation, Renewal & Endorsements</h3>
                  <p>Either party may cancel the Policy in accordance with the terms set out in the Policy document. The Policy may be renewed subject to insurer underwriting and on terms then available. Any change to the Policy (endorsement) must be agreed in writing.</p>
                </section>

                <section id="privacy">
                  <h3>Data Protection & Privacy</h3>
                  <p>We collect and process personal data to underwrite and administer your policy and process claims. Data will be handled in accordance with our Privacy Policy. By agreeing to the Policy you consent to processing necessary for policy performance, including sharing with reinsurers, investigators and regulatory bodies where required.</p>
                </section>

                <section id="law">
                  <h3>Limitation of Liability & Governing Law</h3>
                  <p>The insurer's liability is limited to the amounts and terms set out in the Policy. These Terms & Conditions and any dispute arising from the Policy are governed by the laws of the jurisdiction shown in your Policy schedule.</p>
                </section>

                <section id="contact">
                  <h3>Contact & Complaints</h3>
                  <p>If you have questions, need assistance with a claim or wish to make a complaint, contact our customer service at the email or phone number shown on the website. Complaints will be handled in accordance with our internal complaints procedure and applicable regulations.</p>
                </section>

                <p className="text-xs text-gray-500">Note: This document provides a general summary of common terms used in motor insurance. The full Policy wording, endorsements and the insurer's official schedule form the legally binding contract.</p>
              </div>
            </div>
          </section>
          <PolicyList 
            isAdmin={isAdmin} 
            customerId={!isAdmin ? user?._id : null} 
          />
        </div>
      </div>
    </div>
  );
};

export default Policies;
