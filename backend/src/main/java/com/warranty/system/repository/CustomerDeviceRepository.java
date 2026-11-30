package com.warranty.system.repository;

import com.warranty.system.entity.CustomerDevice;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import java.util.List;

public interface CustomerDeviceRepository extends JpaRepository<CustomerDevice, Long>, JpaSpecificationExecutor<CustomerDevice> {
    List<CustomerDevice> findByCustomerIdOrderByCreatedAtDesc(Long customerId);
    boolean existsBySerialNumberIgnoreCase(String serialNumber);
    boolean existsBySerialNumberIgnoreCaseAndIdNot(String serialNumber, Long id);
    @org.springframework.data.jpa.repository.Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
    @org.springframework.data.jpa.repository.Query("select d from CustomerDevice d where d.id = :id")
    java.util.Optional<CustomerDevice> findLockedById(@org.springframework.data.repository.query.Param("id") Long id);
    boolean existsByBrandId(Long brandId);
    boolean existsByCategoryId(Long categoryId);
}
