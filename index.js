function ipToDecimal(ip) {
  const octets = ip.split(".");
  let decimal = 0;
  for (let i = 0; i < 4; i++) {
    decimal += parseInt(octets[i]) * Math.pow(256, 3 - i);
  }
  return decimal;
}
function decimalToIp(decimal) {
  const octet4 = decimal % 256;
  decimal = Math.floor(decimal / 256);
  const octet3 = decimal % 256;
  decimal = Math.floor(decimal / 256);
  const octet2 = decimal % 256;
  decimal = Math.floor(decimal / 256);
  const octet1 = decimal % 256;
  return octet1 + "." + octet2 + "." + octet3 + "." + octet4;
}
function maskToBits(mask) {
  const octets = mask.split(".");
  let binaryString = "";
  for (let i = 0; i < 4; i++) {
    const octet = parseInt(octets[i]);
    const binary = octet.toString(2).padStart(8, "0");
    binaryString += binary;
  }
  let bits = 0;
  for (let i = 0; i < binaryString.length; i++) {
    if (binaryString[i] === "1") {
      bits++;
    } else {
      break;
    }
  }
  return bits;
}
function bitsToMask(bits) {
  let binaryString = "";
  for (let i = 0; i < bits; i++) {
    binaryString += "1";
  }
  for (let i = bits; i < 32; i++) {
    binaryString += "0";
  }
  const octets = [];
  for (let i = 0; i < 4; i++) {
    const binaryOctet = binaryString.substr(i * 8, 8);
    const decimalOcet = parseInt(binaryOctet, 2);
    octets.push(decimalOcet);
  }
  return octets.join(".");
}
function isValidIp(ip) {
  const octets = ip.split(".");
  if (octets.length !== 4) {
    return false;
  }
  for (let i = 0; i < 4; i++) {
    const octet = parseInt(octets[i]);
    if (isNaN(octet) || octet < 0 || octet > 255) {
      return false;
    }
  }
  return true;
}
function isValidMask(mask) {
  if (mask.startsWith("/")) {
    const bitsString = mask.substring(1);
    const bits = parseInt(bitsString);
    if (isNaN(bits) || bits < 0 || bits > 32) {
      return false;
    }
    return true;
  }
  if (!isValidIp(mask)) {
    return false;
  }
  const bits = maskToBits(mask);
  const regeneratedMask = bitsToMask(bits);
  return mask === regeneratedMask;
}
function parseNetworkWithPrefix(str) {
  const parts = str.split("/");
  if (parts.length !== 2) {
    return null;
  }
  const ip = parts[0].trim();
  const prefixString = parts[1].trim();
  const prefix = parseInt(prefixString);
  if (!isValidIp(ip)) {
    return null;
  }
  if (isNaN(prefix) || prefix < 0 || prefix > 32) {
    return null;
  }
  return { ip: ip, prefix: prefix };
}
function calculateNetworkAndBroadcast(ip, mask) {
  const ipOctets = ip.split(".");
  const maskOctets = mask.split(".");
  const networkOctets = [];
  const broadcastOctets = [];
  for (let i = 0; i < 4; i++) {
    const ipOctet = parseInt(ipOctets[i]);
    const maskOctet = parseInt(maskOctets[i]);
    const networkOctet = ipOctet & maskOctet;
    networkOctets.push(networkOctet);
    const wildcardOctet = 255 - maskOctet;
    const broadcastOctet = networkOctet | wildcardOctet;
    broadcastOctets.push(broadcastOctet);
  }
  const networkId = networkOctets.join(".");
  const broadcastId = broadcastOctets.join(".");
  return { networkId: networkId, broadcastId: broadcastId };
}
function calculateHostRange(networkId, prefix) {
  if (prefix === 32) {
    return { firstHost: networkId, lastHost: networkId, totalHosts: 1 };
  }
  if (prefix === 31) {
    const networkDecimal = ipToDecimal(networkId);
    const firstHost = networkId;
    const lastHost = decimalToIp(networkDecimal + 1);
    return { firstHost: firstHost, lastHost: lastHost, totalHosts: 2 };
  }
  const mask = bitsToMask(prefix);
  const result = calculateNetworkAndBroadcast(networkId, mask);
  const network = result.networkId;
  const broadcast = result.broadcastId;
  const networkDecimal = ipToDecimal(network);
  const broadcastDecimal = ipToDecimal(broadcast);
  const firstHostDecimal = networkDecimal + 1;
  const lastHostDecimal = broadcastDecimal - 1;
  const firstHost = decimalToIp(firstHostDecimal);
  const lastHost = decimalToIp(lastHostDecimal);
  const totalHosts = broadcastDecimal - networkDecimal - 1;
  return { firstHost: firstHost, lastHost: lastHost, totalHosts: totalHosts };
}
function calculateSubnets(networkId, prefix, numSubnets) {
  let bitsNeeded = 0;
  let powerOf2 = 1;
  while (powerOf2 < numSubnets) {
    powerOf2 *= 2;
    bitsNeeded++;
  }
  const newPrefix = prefix + bitsNeeded;
  if (newPrefix > 32) {
    return null;
  }
  const subnetSize = Math.pow(2, 32 - newPrefix);
  const networkDecimal = ipToDecimal(networkId);
  const subnets = [];
  for (let i = 0; i < numSubnets; i++) {
    const subnetIdDecimal = networkDecimal + i * subnetSize;
    const subnetId = decimalToIp(subnetIdDecimal);
    const broadcastDecimal = subnetIdDecimal + subnetSize - 1;
    const broadcastId = decimalToIp(broadcastDecimal);
    const firstHostDecimal = subnetIdDecimal + 1;
    const firstHost = decimalToIp(firstHostDecimal);
    const lastHostDecimal = broadcastDecimal - 1;
    const lastHost = decimalToIp(lastHostDecimal);
    const totalHosts = subnetSize - 2;
    subnets.push({
      subnetNumber: i + 1,
      subnetId: subnetId + "/" + newPrefix,
      firstHost: firstHost,
      lastHost: lastHost,
      broadcastId: broadcastId,
      totalHosts: totalHosts,
    });
  }
  return subnets;
}
function calculateA() {
  const ip = document.getElementById("address").value.trim();
  const maskInput = document.getElementById("smA").value.trim();
  if (!isValidIp(ip)) {
    alert("IP e pavlefshme! Formati i saktë: 192.168.1.130");
    return;
  }
  let mask;
  if (maskInput.startsWith("/")) {
    const bits = parseInt(maskInput.substring(1));
    if (isNaN(bits) || bits < 0 || bits > 32) {
      alert("Prefix i pavlefshëm! Duhet të jetë /0 deri /32");
      return;
    }
    mask = bitsToMask(bits);
  } else {
    mask = maskInput;
  }
  if (!isValidMask(mask)) {
    alert("Subnet Mask i pavlefshëm!");
    return;
  }
  const result = calculateNetworkAndBroadcast(ip, mask);
  document.querySelector(".ansAo").textContent = result.networkId;
  document.querySelector(".ansAt").textContent = result.broadcastId;
  document.querySelector(".answerA").hidden = false;
}
function calculateB() {
  const input = document.getElementById("netB").value.trim();
  const parsed = parseNetworkWithPrefix(input);
  if (!parsed) {
    alert("Format i pavlefshëm! Përdor: 192.168.1.0/24");
    return;
  }
  const result = calculateHostRange(parsed.ip, parsed.prefix);
  document.querySelector(".ansBo").textContent = result.firstHost;
  document.querySelector(".ansBt").textContent = result.lastHost;
  document.querySelector(".ansBth").textContent = result.totalHosts;
  document.querySelector(".answerB").hidden = false;
}
function calculateC() {
  const input = document.getElementById("netC").value.trim();
  const numSubnets = parseInt(document.getElementById("subC").value.trim());
  if (isNaN(numSubnets) || numSubnets < 2) {
    alert("Numri i subnet-eve duhet të jetë të paktën 2!");
    return;
  }
  const parsed = parseNetworkWithPrefix(input);
  if (!parsed) {
    alert("Format i pavlefshëm! Përdor: 192.168.1.0/24");
    return;
  }
  const subnets = calculateSubnets(parsed.ip, parsed.prefix, numSubnets);
  if (!subnets) {
    alert("Nuk mund të krijohen kaq shumë subnet për këtë rrjet!");
    return;
  }
  displaySubnets(subnets);
  document.querySelector(".answerC").hidden = false;
}
function displaySubnets(subnets) {
  const tableBody = document.getElementById("subnet-table-body");
  tableBody.innerHTML = "";
  subnets.forEach((subnet) => {
    const row = document.createElement("tr");
    row.innerHTML = ` <td>${subnet.subnetNumber}</td><td>${subnet.subnetId}</td><td>${subnet.firstHost}</td><td>${subnet.lastHost}</td><td>${subnet.broadcastId}</td><td>${subnet.totalHosts}</td> `;
    tableBody.appendChild(row);
  });
}
function maskToBinary(mask) {
  const octets = mask.split(".");
  const binaryOctets = [];
  for (let i = 0; i < 4; i++) {
    const octet = parseInt(octets[i]);
    const binary = octet.toString(2).padStart(8, "0");
    binaryOctets.push(binary);
  }
  return binaryOctets.join(".");
}
function maskToWildCard(mask) {
  const octets = mask.split(".");
  const wildcardOctets = [];
  for (let i = 0; i < 4; i++) {
    const octet = parseInt(octets[i]);
    const wildcardOctet = 255 - octet;
    wildcardOctets.push(wildcardOctet);
  }
  return wildcardOctets.join(".");
}
function calculateD() {
  const maskInput = document.getElementById("maskD").value.trim();
  let mask;
  if (maskInput.startsWith("/")) {
    const bits = parseInt(maskInput.substring(1));
    if (isNaN(bits) || bits < 0 || bits > 32) {
      alert("Prefix i pavlefshëm! Duhet të jetë /0 deri /32");
      return;
    }
    mask = bitsToMask(bits);
  } else {
    mask = maskInput;
  }
  if (!isValidMask(mask)) {
    alert("Subnet Mask i pavlefshëm!");
    return;
  }
  const decimal = mask;
  const binary = maskToBinary(mask);
  const cidr = "/" + maskToBits(mask);
  const wildcard = maskToWildCard(mask);
  document.querySelector(".ansDo").textContent = decimal;
  document.querySelector(".ansDt").textContent = binary;
  document.querySelector(".ansDth").textContent = cidr;
  document.querySelector(".ansDf").textContent = wildcard;
  document.querySelector(".answerD").hidden = false;
}
function calculateVLSM(networkId, prefix, hostsArray) {
  const sortedHosts = [];
  for (let i = 0; i < hostsArray.length; i++) {
    sortedHosts.push(hostsArray[i]);
  }
  for (let i = 0; i < sortedHosts.length; i++) {
    for (let j = i + 1; j < sortedHosts.length; j++) {
      if (sortedHosts[i] < sortedHosts[j]) {
        const temp = sortedHosts[i];
        sortedHosts[i] = sortedHosts[j];
        sortedHosts[j] = temp;
      }
    }
  }
  let currentNetworkDecimal = ipToDecimal(networkId);
  const subnets = [];
  for (let i = 0; i < sortedHosts.length; i++) {
    const hostsNeeded = sortedHosts[i];
    const addressNeeded = hostsNeeded + 2;
    let hostBits = 0;
    let addressAvailable = 1;
    while (addressAvailable < addressNeeded) {
      hostBits++;
      addressAvailable = Math.pow(2, hostBits);
    }
    const newPrefix = 32 - hostBits;
    if (newPrefix < prefix) {
      return null;
    }
    const subnetSize = Math.pow(2, hostBits);
    const subnetId = decimalToIp(currentNetworkDecimal);
    const broadcastDecimal = currentNetworkDecimal + subnetSize - 1;
    const broadcastId = decimalToIp(broadcastDecimal);
    const firstHost = decimalToIp(currentNetworkDecimal + 1);
    const lastHost = decimalToIp(broadcastDecimal - 1);
    const hostsAvailable = subnetSize - 2;
    subnets.push({
      subnetNumber: i + 1,
      hostsRequested: hostsNeeded,
      subnetId: subnetId + "/" + newPrefix,
      firstHost: firstHost,
      lastHost: lastHost,
      broadcastId: broadcastId,
      hostsAvailable: hostsAvailable,
    });
    currentNetworkDecimal += subnetSize;
  }
  return subnets;
}
function displayVLSM(subnets) {
  const tableBody = document.getElementById("vlsm-table-body");
  tableBody.innerHTML = "";
  subnets.forEach((subnet) => {
    const row = document.createElement("tr");
    row.innerHTML = `
        <td>${subnet.subnetNumber}</td>
        <td>${subnet.hostsRequested}</td>
        <td>${subnet.subnetId}</td>
        <td>${subnet.firstHost}</td>
        <td>${subnet.lastHost}</td>
        <td>${subnet.broadcastId}</td>
        <td>${subnet.hostsAvailable}</td>
        `;
    tableBody.appendChild(row);
  });
}
function calculateE() {
  const input = document.getElementById("netE").value.trim();
  const hostsInput = document.getElementById("hostsE").value.trim();
  const parsed = parseNetworkWithPrefix(input);
  if (!parsed) {
    alert("Format i pavlefshëm! Përdor: 192.168.1.0/24");
    return;
  }
  const hostsArray = hostsInput.split(",").map((h) => parseInt(h.trim()));
  for (let i = 0; i < hostsArray.length; i++) {
    if (isNaN(hostsArray[i]) || hostsArray[i] < 1) {
      alert("Numrat e host-eve duhet të jenë të vlefshëm dhe > 0!");
      return;
    }
  }
  const subnets = calculateVLSM(parsed.ip, parsed.prefix, hostsArray);
  if (!subnets) {
    alert("Nuk ka hapësirë të mjaftueshme për të gjitha subnet-et!");
    return;
  }
  displayVLSM(subnets);
  document.querySelector(".answerE").hidden = false;
}
