package com.warranty.system.service;

import com.warranty.system.dto.request.PartInput;
import com.warranty.system.dto.response.RepairCosts;
import com.warranty.system.entity.enums.RequestStatus;
import com.warranty.system.repository.RepairRequestRepository;
import com.warranty.system.security.CustomUserDetails;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@EnabledIfEnvironmentVariable(named = "PARTS_TEST_DB", matches = "true")
class RepairPartsPostgresIT {
    @Autowired RepairRequestService service;
    @Autowired RepairRequestRepository requests;
    @Autowired EntityManager em;

    private RepairCosts reload(Long id, CustomUserDetails owner) {
        em.flush();
        em.clear();
        return service.getDetail(id, owner).getCosts();
    }

    @Test @Transactional
    void persistAndReloadEachChange() {
        var request = requests.findAll().stream()
                .filter(r -> r.getStatus() == RequestStatus.IN_PROGRESS && r.getParts().isEmpty())
                .findFirst().orElseThrow();
        var owner = new CustomUserDetails(request.getCustomer());
        var id = request.getId();
        request.setEstimatedCost(BigDecimal.valueOf(100000));
        request.setLaborCost(request.getEstimatedCost());
        Long actor = request.getTechnician().getId();
        Long version = request.getCostVersion();
        em.flush();
        em.clear();
        var added = service.addPart(id, new PartInput("Pin", 2, BigDecimal.valueOf(150000)), version, actor);
        var partId = added.parts().get(0).id();
        assertNotNull(partId);
        assertEquals(400000, reload(id, owner).totalCost().intValueExact());
        service.changeQuantity(id, partId, 1, added.version(), actor);
        assertEquals(250000, reload(id, owner).totalCost().intValueExact());
        var changed = reload(id, owner);
        var decision = service.respondToExtraCost(id, new PartInput.Decision(changed.version(), true), owner.getId());
        assertFalse(decision.getCosts().requiresApproval());
        assertEquals(250000, service.getMyRequests(owner.getId(), null).stream().filter(r -> r.getId().equals(id))
                .findFirst().orElseThrow().getCosts().customerTotal().intValueExact());
        service.removePart(id, partId, decision.getCosts().version(), actor);
        var end = reload(id, owner);
        assertTrue(end.parts().isEmpty());
        assertEquals(100000, end.totalCost().intValueExact());
    }
}
