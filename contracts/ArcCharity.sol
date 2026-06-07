// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract ArcCharity {
    struct Campaign { address beneficiary; string name; string mission; string category; uint256 raised; uint256 donorCount; bool active; uint256 createdAt; }
    struct Donation { address donor; uint256 campaignId; uint256 amount; string message; uint256 timestamp; }
    Campaign[] public campaigns;
    Donation[] public donations;
    mapping(uint256 => mapping(address => uint256)) public myDonations;
    event CampaignCreated(uint256 indexed id, address beneficiary, string name);
    event Donated(uint256 indexed campaignId, address donor, uint256 amount);

    function create(string calldata name, string calldata mission, string calldata category) external {
        campaigns.push(Campaign(msg.sender, name, mission, category, 0, 0, true, block.timestamp));
        emit CampaignCreated(campaigns.length - 1, msg.sender, name);
    }
    function donate(uint256 id, string calldata message) external payable {
        Campaign storage c = campaigns[id];
        require(c.active && msg.value > 0, "Invalid");
        bool newDonor = myDonations[id][msg.sender] == 0;
        myDonations[id][msg.sender] += msg.value;
        if (newDonor) c.donorCount++;
        c.raised += msg.value;
        donations.push(Donation(msg.sender, id, msg.value, message, block.timestamp));
        (bool ok,) = payable(c.beneficiary).call{value: msg.value}("");
        require(ok, "Transfer failed");
        emit Donated(id, msg.sender, msg.value);
    }
    function getRecentDonations(uint256 count) external view returns (Donation[] memory) {
        uint256 total = donations.length;
        uint256 n = count > total ? total : count;
        Donation[] memory result = new Donation[](n);
        for (uint256 i = 0; i < n; i++) result[i] = donations[total - n + i];
        return result;
    }
    function getCampaign(uint256 id) external view returns (Campaign memory) { return campaigns[id]; }
    function totalCampaigns() external view returns (uint256) { return campaigns.length; }
}
