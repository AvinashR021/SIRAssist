const supportedLanguages = ['en', 'kn', 'hi', 'te', 'ta'];

const faq = {
  en: {
    upload: 'Open My Documents, choose Upload Document, select a PDF or image under 5 MB, and submit it. An approved volunteer from your region will review it.',
    status: 'Open the dashboard or My Documents to see the current review status and volunteer feedback.',
    requirements: 'Document requirements depend on the request type. Use the document requirement list shown in the application and upload clear, readable copies.',
    volunteer: 'The system assigns an approved volunteer based on the citizen region. The assignment and contact details appear in My Documents when available.',
    scope: 'SIRAssist is an academic demonstration, not an official government platform. It does not determine legal eligibility or government approval.',
    default: 'I can help with SIRAssist workflows, document uploads, verification requests, review status, and volunteer assistance.'
  },
  kn: {
    upload: 'ನನ್ನ ದಾಖಲೆಗಳಿಗೆ ಹೋಗಿ, ದಾಖಲೆ ಅಪ್‌ಲೋಡ್ ಆಯ್ಕೆಮಾಡಿ, 5 MB ಒಳಗಿನ PDF ಅಥವಾ ಚಿತ್ರವನ್ನು ಆಯ್ಕೆ ಮಾಡಿ ಸಲ್ಲಿಸಿ. ನಿಮ್ಮ ಪ್ರದೇಶದ ಅನುಮೋದಿತ ಸ್ವಯಂಸೇವಕರು ಪರಿಶೀಲಿಸುತ್ತಾರೆ.',
    status: 'ಡ್ಯಾಶ್‌ಬೋರ್ಡ್ ಅಥವಾ ನನ್ನ ದಾಖಲೆಗಳಲ್ಲಿ ಪ್ರಸ್ತುತ ಪರಿಶೀಲನಾ ಸ್ಥಿತಿ ಮತ್ತು ಪ್ರತಿಕ್ರಿಯೆ ನೋಡಿ.',
    requirements: 'ದಾಖಲೆ ಅವಶ್ಯಕತೆಗಳು ವಿನಂತಿ ಪ್ರಕಾರವನ್ನು ಅವಲಂಬಿಸಿವೆ. ಅಪ್ಲಿಕೇಶನ್‌ನ ಪಟ್ಟಿಯನ್ನು ನೋಡಿ ಮತ್ತು ಸ್ಪಷ್ಟ ಪ್ರತಿಗಳನ್ನು ಅಪ್‌ಲೋಡ್ ಮಾಡಿ.',
    volunteer: 'ನಾಗರಿಕರ ಪ್ರದೇಶದ ಆಧಾರದ ಮೇಲೆ ಅನುಮೋದಿತ ಸ್ವಯಂಸೇವಕರನ್ನು ವ್ಯವಸ್ಥೆ ನಿಯೋಜಿಸುತ್ತದೆ.',
    scope: 'SIRAssist ಶೈಕ್ಷಣಿಕ ಪ್ರದರ್ಶನ ಮಾತ್ರ; ಇದು ಅಧಿಕೃತ ಸರ್ಕಾರಿ ವೇದಿಕೆ ಅಲ್ಲ.',
    default: 'SIRAssist ಕಾರ್ಯಪ್ರವಾಹ, ದಾಖಲೆ ಅಪ್‌ಲೋಡ್, ಪರಿಶೀಲನೆ ಸ್ಥಿತಿ ಮತ್ತು ಸ್ವಯಂಸೇವಕ ಸಹಾಯದ ಬಗ್ಗೆ ನಾನು ಸಹಾಯ ಮಾಡಬಹುದು.'
  },
  hi: {
    upload: 'मेरे दस्तावेज़ खोलें, दस्तावेज़ अपलोड करें चुनें, 5 MB से कम PDF या चित्र चुनें और जमा करें। आपके क्षेत्र का अनुमोदित स्वयंसेवक इसकी समीक्षा करेगा।',
    status: 'वर्तमान समीक्षा स्थिति और स्वयंसेवक प्रतिक्रिया डैशबोर्ड या मेरे दस्तावेज़ में देखें।',
    requirements: 'दस्तावेज़ की आवश्यकता अनुरोध प्रकार पर निर्भर है। एप्लिकेशन में दी गई सूची देखें और स्पष्ट प्रतियाँ अपलोड करें।',
    volunteer: 'प्रणाली नागरिक के क्षेत्र के आधार पर अनुमोदित स्वयंसेवक नियुक्त करती है।',
    scope: 'SIRAssist एक शैक्षणिक प्रदर्शन है; यह आधिकारिक सरकारी मंच नहीं है।',
    default: 'मैं SIRAssist कार्यप्रवाह, दस्तावेज़ अपलोड, सत्यापन स्थिति और स्वयंसेवक सहायता में मदद कर सकता हूँ।'
  },
  te: {
    upload: 'నా పత్రాలు తెరిచి, పత్రాన్ని అప్‌లోడ్ చేయండి ఎంచుకుని, 5 MB లోపు PDF లేదా చిత్రాన్ని ఎంచుకుని సమర్పించండి. మీ ప్రాంత వాలంటీర్ సమీక్షిస్తారు.',
    status: 'డాష్‌బోర్డ్ లేదా నా పత్రాలలో ప్రస్తుత సమీక్ష స్థితి మరియు వాలంటీర్ ప్రతిస్పందన చూడండి.',
    requirements: 'పత్ర అవసరాలు అభ్యర్థన రకంపై ఆధారపడి ఉంటాయి. అప్లికేషన్‌లోని జాబితాను చూసి స్పష్టమైన ప్రతులను అప్‌లోడ్ చేయండి.',
    volunteer: 'పౌరుడి ప్రాంతం ఆధారంగా ఆమోదిత వాలంటీర్‌ను వ్యవస్థ కేటాయిస్తుంది.',
    scope: 'SIRAssist విద్యా ప్రదర్శన మాత్రమే; ఇది అధికారిక ప్రభుత్వ వేదిక కాదు.',
    default: 'SIRAssist పనివిధానం, పత్ర అప్‌లోడ్, ధృవీకరణ స్థితి మరియు వాలంటీర్ సహాయంలో నేను సహాయం చేయగలను.'
  },
  ta: {
    upload: 'என் ஆவணங்களைத் திறந்து, ஆவணத்தைப் பதிவேற்றுக என்பதைத் தேர்வு செய்து, 5 MB-க்குள் உள்ள PDF அல்லது படத்தைச் சமர்ப்பிக்கவும். உங்கள் பகுதி தன்னார்வலர் மதிப்பாய்வு செய்வார்.',
    status: 'டாஷ்போர்டு அல்லது என் ஆவணங்களில் தற்போதைய மதிப்பாய்வு நிலை மற்றும் தன்னார்வலர் கருத்தைப் பார்க்கவும்.',
    requirements: 'ஆவணத் தேவைகள் கோரிக்கை வகையைப் பொறுத்தவை. பயன்பாட்டில் உள்ள பட்டியலைப் பார்த்து தெளிவான பிரதிகளைப் பதிவேற்றவும்.',
    volunteer: 'குடிமகனின் பகுதியின் அடிப்படையில் அங்கீகரிக்கப்பட்ட தன்னார்வலரை அமைப்பு ஒதுக்கும்.',
    scope: 'SIRAssist ஒரு கல்வி விளக்கம் மட்டுமே; இது அதிகாரப்பூர்வ அரசு தளம் அல்ல.',
    default: 'SIRAssist பணிப்பாய்வு, ஆவணப் பதிவேற்றம், சரிபார்ப்பு நிலை மற்றும் தன்னார்வலர் உதவியில் நான் உதவ முடியும்.'
  }
};

function getFaqResponse(query, language = 'en') {
  const lang = supportedLanguages.includes(language) ? language : 'en';
  const normalized = query.toLowerCase();
  const content = faq[lang];
  if (/upload|अपलोड|ಅಪ್|అప్|பதிவேற்ற/.test(normalized)) return content.upload;
  if (/status|pending|ಸ್ಥಿತಿ|स्थिति|స్థితి|நிலை/.test(normalized)) return content.status;
  if (/document|proof|दस्तावेज|ದಾಖಲೆ|పత్ర|ஆவண/.test(normalized)) return content.requirements;
  if (/volunteer|स्वयंसेवक|ಸ್ವಯಂಸೇವಕ|వాలంటీర్|தன்னார்வலர்/.test(normalized)) return content.volunteer;
  if (/official|government|सरकारी|ಸರ್ಕಾರಿ|ప్రభుత్వ|அரசு/.test(normalized)) return content.scope;
  return content.default;
}

module.exports = { supportedLanguages, getFaqResponse, faq };
