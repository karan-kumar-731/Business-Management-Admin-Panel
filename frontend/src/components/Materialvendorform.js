import { useState, useEffect } from "react";
import "../css/Vendorform.css";
import { useNavigate } from "react-router-dom";
import axios from "axios";

export default function VendorForm() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    vendorName: "",
    pocName: "",
    pocContact: "",
    vendorAddress: "",
    pinCode: "",
    gstNumber: "",
    serviceType: "",
    documents: {
      aadhaar: null,
      pan: null,
      voterId: null,
      gstCertificate: null,
    },
    accountNo: "",
    ifscCode: "",
    accountHolderName: "",
    bankName: "",
    createdBy: localStorage.getItem('userEmail') || "",
  });

  const [errors, setErrors] = useState({});
  const [documentTypes, setDocumentTypes] = useState([]);

  useEffect(() => {
    const fetchDocumentTypes = async () => {
      try {
        const response = await axios.get("      http://localhost:8005/Vendor/GetDocumentTypes");
        setDocumentTypes(response.data.Data);
      } catch (error) {
        console.error("Error fetching document types:", error);
      }
    };
    fetchDocumentTypes();
  }, []);

  const validate = () => {
    let tempErrors = {};
    if (!formData.vendorName) tempErrors.vendorName = "Vendor Name is required";
    if (!formData.pocName) tempErrors.pocName = "POC Name is required";
    if (!formData.pocContact.match(/^[6-9]\d{9}$/)) tempErrors.pocContact = "Invalid Contact Number (must be 10 digits starting with 6-9)";
    if (!formData.vendorAddress) tempErrors.vendorAddress = "Vendor Address is required";
    if (!formData.pinCode.match(/^\d{6}$/)) tempErrors.pinCode = "Pin Code must be a 6-digit number";
    if (formData.gstNumber && !formData.gstNumber.match(/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/))
      tempErrors.gstNumber = "Invalid GST Number";
    if (!formData.serviceType) tempErrors.serviceType = "Service Type is required";
    if (!formData.accountNo.match(/^\d{9,18}$/)) tempErrors.accountNo = "Invalid Account Number (must be 9-18 digits)";
    if (!formData.ifscCode.match(/^[A-Z]{4}0[A-Z0-9]{6}$/)) tempErrors.ifscCode = "Invalid IFSC Code";
    if (!formData.accountHolderName) tempErrors.accountHolderName = "Account Holder Name is required";
    if (!formData.bankName) tempErrors.bankName = "Bank Name is required";

    setErrors(tempErrors);
    return Object.keys(tempErrors).length === 0;
  };

  const handleFileChange = (e, docType) => {
    setFormData({
      ...formData,
      documents: { ...formData.documents, [docType]: e.target.files[0] },
    });
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (validate()) {
      const dataToSend = {
        VendorName: formData.vendorName,
        PocName: formData.pocName,
        PocContact: formData.pocContact,
        VendorAddress: formData.vendorAddress,
        PinCode: formData.pinCode,
        GstNumber: formData.gstNumber,
        ServiceType: formData.serviceType,
        AccountNo: formData.accountNo,
        IfscCode: formData.ifscCode,
        AccountHolderName: formData.accountHolderName,
        BankName: formData.bankName,
        CreatedBy: formData.createdBy,
      };

      try {
        const vendorResponse = await axios.post(
          "      http://localhost:8005/Vendor/AddVendor",
          dataToSend,
          { 
            headers: { 
              "Content-Type": "application/json",
              "User-Email": formData.createdBy,
            } 
          }
        );
        const vendorCode = vendorResponse.data.Data.VendorCode;
        console.log("Vendor Added:", vendorResponse.data);

        const uploadPromises = Object.entries(formData.documents)
          .filter(([_, file]) => file !== null)
          .map(async ([docType, file]) => {
            const docTypeId = documentTypes.find((dt) => {
              if (docType === "aadhaar") return dt.DocumentTypeName === "ID Proof";
              if (docType === "pan") return dt.DocumentTypeName === "ID Proof";
              if (docType === "voterId") return dt.DocumentTypeName === "ID Proof";
              if (docType === "gstCertificate") return dt.DocumentTypeName === "GST Certificate";
              return false;
            })?.DocumentTypeId;

            if (!docTypeId) throw new Error(`Document type not found for ${docType}`);

            const formDataUpload = new FormData();
            formDataUpload.append("VendorCode", vendorCode);
            formDataUpload.append("DocumentTypeId", docTypeId);
            formDataUpload.append("UploadedBy", formData.createdBy);
            formDataUpload.append("file", file);

            return axios.post(
              "      http://localhost:8005/Vendor/UploadDocument",
              formDataUpload,
              { headers: { "Content-Type": "multipart/form-data" } }
            );
          });

        await Promise.all(uploadPromises);
        console.log("Documents Uploaded Successfully");

        alert("Vendor Registered Successfully!");
        navigate("/servicevendor");
      } catch (error) {
        console.error("Error submitting form:", error.response?.data || error.message);
        alert("Failed to register vendor: " + (error.response?.data?.Message || error.message));
      }
    }
  };

  const handleBack = () => {
    navigate("/service");
  };

  return (
    <div className="vendor-form-container">
      <form onSubmit={handleSubmit}>
        <div className="form-grid">
          <div className="input-group">
            <label>Vendor Name</label>
            <input type="text" name="vendorName" value={formData.vendorName} onChange={handleChange} />
            {errors.vendorName && <span className="error">{errors.vendorName}</span>}
          </div>

          <div className="input-group">
            <label>POC Name</label>
            <input type="text" name="pocName" value={formData.pocName} onChange={handleChange} />
            {errors.pocName && <span className="error">{errors.pocName}</span>}
          </div>

          <div className="input-group">
            <label>POC Contact</label>
            <input type="text" name="pocContact" value={formData.pocContact} onChange={handleChange} />
            {errors.pocContact && <span className="error">{errors.pocContact}</span>}
          </div>

          <div className="input-group">
            <label>Pin Code</label>
            <input type="text" name="pinCode" value={formData.pinCode} onChange={handleChange} />
            {errors.pinCode && <span className="error">{errors.pinCode}</span>}
          </div>

          <div className="input-group">
            <label>GST Number</label>
            <input type="text" name="gstNumber" value={formData.gstNumber} onChange={handleChange} />
            {errors.gstNumber && <span className="error">{errors.gstNumber}</span>}
          </div>

          <div className="input-group">
            <label>Service Type</label>
            <select name="serviceType" value={formData.serviceType} onChange={handleChange}>
              <option value="">Select</option>
              <option value="Electrical">Electrical</option>
              <option value="Plumbing">Plumbing</option>
              <option value="Construction">Construction</option>
            </select>
            {errors.serviceType && <span className="error">{errors.serviceType}</span>}
          </div>

          <div className="input-group">
            <label>Account Number</label>
            <input type="text" name="accountNo" value={formData.accountNo} onChange={handleChange} />
            {errors.accountNo && <span className="error">{errors.accountNo}</span>}
          </div>

          <div className="input-group">
            <label>IFSC Code</label>
            <input type="text" name="ifscCode" value={formData.ifscCode} onChange={handleChange} />
            {errors.ifscCode && <span className="error">{errors.ifscCode}</span>}
          </div>

          <div className="input-group">
            <label>Account Holder Name</label>
            <input type="text" name="accountHolderName" value={formData.accountHolderName} onChange={handleChange} />
            {errors.accountHolderName && <span className="error">{errors.accountHolderName}</span>}
          </div>

          <div className="input-group">
            <label>Bank Name</label>
            <input type="text" name="bankName" value={formData.bankName} onChange={handleChange} />
            {errors.bankName && <span className="error">{errors.bankName}</span>}
          </div>

          <div className="input-group full-width">
            <label>Vendor Address</label>
            <textarea name="vendorAddress" value={formData.vendorAddress} onChange={handleChange}></textarea>
            {errors.vendorAddress && <span className="error">{errors.vendorAddress}</span>}
          </div>

          <div className="input-group full-width">
            <label>Upload Documents</label>
            <div className="file-inputs">
              <input type="file" onChange={(e) => handleFileChange(e, "aadhaar")} /> Aadhaar Card <br />
              <input type="file" onChange={(e) => handleFileChange(e, "pan")} /> PAN Card <br />
              <input type="file" onChange={(e) => handleFileChange(e, "voterId")} /> Voter ID <br />
              <input type="file" onChange={(e) => handleFileChange(e, "gstCertificate")} /> GST Certificate
            </div>
          </div>
        </div>

        <input
          type="hidden"
          name="createdBy"
          value={formData.createdBy}
        />

        <div className="button-group">
          <button  type="submit">Register </button>
          <button type="button" onClick={handleBack}>Back</button>
        </div>
      </form>
    </div>
  );
}